import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { adminFetch } from "@/lib/adminFetch";
import { AdminEmpty, PageHeading, Panel, TableWrap, Td, Th } from "@/components/admin/AdminUI";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ObiesImportPanel } from "@/components/admin/ObiesImportPanel";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  resendMembershipWelcome,
  updateMembershipStatus,
  verifyMembershipPayment,
} from "@/adminActions";
import type { MembershipDoc, MembershipStatus } from "@/lib/membershipsClient";
import { formatDate, formatPrice } from "@/lib/utils";

/** The membership's own state. Mirrors the vocabulary on the entity — and is
 * deliberately not the same column as the payment, because the money and the
 * place are different facts. */
const STATUS_TONE: Record<MembershipStatus, "success" | "accent" | "neutral"> = {
  active: "success",
  pending: "accent",
  expired: "neutral",
  cancelled: "neutral",
};

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Awaiting payment" },
  { key: "active", label: "Active" },
  { key: "expired", label: "Expired" },
  { key: "cancelled", label: "Cancelled" },
];

const DAY = 86_400_000;
/** OBIES stores a programme with no end as 36500 days. */
const isLifetime = (m: MembershipDoc) => m.durationDays >= 36500;

/** "1 year", "6 months", "45 days": the length of the term bought, in plain words. */
function termLabel(days: number): string {
  if (days >= 36500) return "Lifetime";
  if (days >= 360 && Math.abs(days / 365 - Math.round(days / 365)) < 0.03) { const y = Math.round(days / 365); return `${y} year${y === 1 ? "" : "s"}`; }
  if (days >= 28 && Math.abs(days / 30.4 - Math.round(days / 30.4)) < 0.15) { const mo = Math.round(days / 30.4); return `${mo} month${mo === 1 ? "" : "s"}`; }
  return `${days} day${days === 1 ? "" : "s"}`;
}

/** How much validity is left on a membership: the words, the colour, and the number of days (for sorting). */
function timeLeft(m: MembershipDoc): { text: string; tone: "success" | "accent" | "danger" | "neutral"; days: number | null } {
  if (m.status === "pending") return { text: "Not started", tone: "neutral", days: null };
  if (m.status === "cancelled") return { text: "Cancelled", tone: "neutral", days: null };
  if (isLifetime(m)) return { text: "Lifetime", tone: "success", days: Number.MAX_SAFE_INTEGER };
  if (!m.endDate) return { text: "—", tone: "neutral", days: null };
  const days = Math.ceil((new Date(m.endDate).getTime() - Date.now()) / DAY);
  if (m.status === "expired" || days < 0) { const ago = Math.max(1, -days); return { text: `Expired ${ago} day${ago === 1 ? "" : "s"} ago`, tone: "danger", days: days }; }
  if (days === 0) return { text: "Ends today", tone: "danger", days };
  return { text: `${days} day${days === 1 ? "" : "s"} left`, tone: days <= 30 ? "accent" : "success", days };
}

export default function MembershipsList() {
  const { user } = useAuth();
  const { confirm, confirmDialog } = useConfirm();
  const [memberships, setMemberships] = useState<MembershipDoc[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [programme, setProgramme] = useState("all");
  const [sort, setSort] = useState<"newest" | "ending" | "name">("newest");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const query = filter === "all" ? "" : `?status=${filter}`;
    const res = await adminFetch(`${__API_URL__}/memberships${query}`);
    if (res.ok) setMemberships((await res.json()) as MembershipDoc[]);
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Verifying the payment is also what starts the membership — the Backend
   * stamps the term, applies the perks and sends the welcome email off the
   * back of it. The dialog says so, because "mark as paid" reads like
   * bookkeeping and this is not only that.
   */
  /** Opens the screenshot a payer sent, through the guarded route (a plain link would carry no login). */
  async function openProof(membership: MembershipDoc) {
    setNotice(null);
    const res = await adminFetch(`${__API_URL__}/memberships/${membership._id}/payment-proof`);
    if (!res.ok) {
      setNotice({ ok: false, text: "Could not open that screenshot." });
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const w = window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000); // long enough for the new tab to read it
    if (w) w.opener = null;
  }

  async function verify(membership: MembershipDoc) {
    const agreed = await confirm({
      title: `Confirm payment for ${membership.name}?`,
      message: `This starts the ${membership.planName} membership: the term begins today, the perks are applied and a welcome email goes out.`,
      detail: `Match ${formatPrice(membership.amountCents, membership.currency)} against reference ${
        membership.paymentRef ?? "—"
      } on the bank statement first.${membership.paymentProofFile ? " They sent a screenshot: use \"View payment screenshot\" on the row." : ""}`,
      confirmLabel: "Confirm payment",
    });
    if (!agreed) return;

    setBusyId(membership._id);
    setNotice(null);
    try {
      await verifyMembershipPayment(membership._id);
      setNotice({ ok: true, text: `${membership.name}'s membership is active.` });
      await load();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Could not confirm that payment.",
      });
    } finally {
      setBusyId(null);
    }
  }

  /**
   * Send the welcome again — offered on every active membership, including one
   * that has already had it. A welcome gets lost or filtered, or goes out while
   * SMTP is down, and the member is entitled to it either way.
   *
   * The reply carries whether it actually sent: MailService swallows failures,
   * so without checking, a click against a dead SMTP host would report success.
   */
  async function resendWelcome(membership: MembershipDoc) {
    setBusyId(membership._id);
    setNotice(null);
    try {
      const { sent } = await resendMembershipWelcome(membership._id);
      setNotice(
        sent
          ? { ok: true, text: `Welcome email sent to ${membership.email}.` }
          : {
              ok: false,
              text: `Could not send to ${membership.email} — the mail server refused it. Check SMTP settings.`,
            },
      );
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Could not resend the welcome email.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(membership: MembershipDoc) {
    const agreed = await confirm({
      title: `Cancel ${membership.name}'s membership?`,
      message: "It stops counting as active immediately.",
      detail:
        "Any perks it granted come off with it — including the mailing list, unless they were already subscribed before they joined.",
      confirmLabel: "Cancel membership",
      tone: "danger",
    });
    if (!agreed) return;

    setBusyId(membership._id);
    setNotice(null);
    try {
      await updateMembershipStatus(membership._id, "cancelled");
      await load();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Could not cancel that membership.",
      });
    } finally {
      setBusyId(null);
    }
  }

  if (!user) return null;

  const all = memberships ?? [];
  // the programmes (plans) that appear, for the filter
  const programmes = [...new Set(all.map((m) => m.planName))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const q = search.trim().toLowerCase();
  const rows = all
    .filter((m) => programme === "all" || m.planName === programme)
    .filter((m) => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.planName.toLowerCase().includes(q))
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name) || a.planName.localeCompare(b.planName);
      if (sort === "ending") {
        // soonest to run out first; expired ones next, then those with no date, lifetime last
        const rank = (m: MembershipDoc) => { const t = timeLeft(m); return t.days === null ? Number.MAX_SAFE_INTEGER - 1 : t.days; };
        return rank(a) - rank(b);
      }
      return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
    });
  const active = all.filter((m) => m.status === "active");
  const endingSoon = active.filter((m) => { const t = timeLeft(m); return t.days !== null && t.days >= 0 && t.days <= 30 && !isLifetime(m); }).length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Memberships"
        description={`${rows.length} ${filter === "all" ? "in total" : FILTERS.find((f) => f.key === filter)?.label.toLowerCase()}${rows.length !== all.length ? ` (of ${all.length})` : ""}${filter === "all" || filter === "active" ? ` · ${endingSoon} ending in the next 30 days` : ""}`}
        action={
          <ButtonLink to="/admin/memberships/plans" size="sm" variant="secondary">
            <Icon name="settings" size={15} />
            Plans
          </ButtonLink>
        }
      />

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={
              filter === f.key
                ? "rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-foreground)]"
                : "rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
            }
          >
            {f.label}
          </button>
        ))}
      </nav>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
          Find a student
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or programme" className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-normal text-[var(--text-primary)]" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
          Programme
          <select value={programme} onChange={(e) => setProgramme(e.target.value)} className="h-10 max-w-[18rem] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-normal text-[var(--text-primary)]">
            <option value="all">All programmes</option>
            {programmes.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-normal text-[var(--text-primary)]">
            <option value="newest">Newest first</option>
            <option value="ending">Validity ending soonest</option>
            <option value="name">Student name</option>
          </select>
        </label>
      </div>

      {notice && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={
            notice.ok
              ? "rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
              : "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200"
          }
        >
          {notice.text}
        </p>
      )}

      <Panel>
        {memberships && rows.length === 0 ? (
          <AdminEmpty message={all.length ? "No student matches that search." : "No memberships here yet."} />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Programme</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th>Validity</Th>
                <Th>Time left</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m._id} className="hover:bg-[var(--surface-sunken)]">
                  <Td>
                    <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
                    <span className="block text-xs text-[var(--text-muted)]">{m.email}</span>
                    {m.company && (
                      <span className="block text-xs text-[var(--text-muted)]">{m.company}</span>
                    )}
                  </Td>
                  <Td className="text-[var(--text-secondary)]">
                    {m.planName}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {m.paymentStatus === "not-required" ? (
                      <span className="text-[var(--text-secondary)]">
                        {m.couponCode ? "Paid: 100% coupon" : "Free"}
                        {m.couponCode && <span className="block text-xs text-[var(--text-muted)]">coupon {m.couponCode}</span>}
                      </span>
                    ) : (
                      <>
                        <span className="text-[var(--text-secondary)]">
                          {formatPrice(m.amountCents, m.currency)}
                        </span>
                        {m.couponCode && (
                          <span className="block text-xs text-[var(--text-muted)]">
                            coupon {m.couponCode} (−{formatPrice(m.discountCents ?? 0, m.currency)})
                          </span>
                        )}
                        <span className="block text-xs text-[var(--text-muted)]">
                          {/* The reference is what the admin matches on the
                              bank statement, so it belongs next to the amount
                              rather than behind a click. */}
                          {m.paymentStatus === "paid"
                            ? "Received"
                            : m.paymentStatus === "claimed"
                              ? `Claimed · ${m.paymentRef ?? "—"}`
                              : `Unpaid · ${m.paymentRef ?? "—"}`}
                        </span>
                        {m.paymentProofFile && (
                          <button type="button" onClick={() => void openProof(m)} className="mt-0.5 text-xs font-medium text-[var(--accent)] underline underline-offset-2">
                            View payment screenshot
                          </button>
                        )}
                      </>
                    )}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONE[m.status]}>{m.status}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-[var(--text-secondary)]">
                    {m.status === "pending" ? (
                      <>
                        <span className="text-[var(--text-primary)]">{termLabel(m.durationDays)}</span>
                        <span className="block text-xs text-[var(--text-muted)]">starts when paid</span>
                      </>
                    ) : (
                      <>
                        <span className="text-[var(--text-primary)]">{isLifetime(m) ? "Lifetime, no end date" : m.endDate ? `Until ${formatDate(m.endDate)}` : "—"}</span>
                        <span className="block text-xs text-[var(--text-muted)]">
                          {m.startDate ? `from ${formatDate(m.startDate)}` : ""}{m.startDate && !isLifetime(m) ? " · " : ""}{isLifetime(m) ? "" : termLabel(m.durationDays)}
                        </span>
                      </>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {(() => { const t = timeLeft(m); return <Badge tone={t.tone === "danger" || t.tone === "accent" ? "neutral" : t.tone}><span className={t.tone === "danger" ? "text-red-500" : t.tone === "accent" ? "text-amber-500" : ""}>{t.text}</span></Badge>; })()}
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-2">
                      {m.status === "pending" && m.paymentStatus !== "not-required" && (
                        <Button
                          size="sm"
                          disabled={busyId === m._id}
                          onClick={() => void verify(m)}
                        >
                          {busyId === m._id ? "Confirming…" : "Confirm payment"}
                        </Button>
                      )}
                      {m.status === "active" && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busyId === m._id}
                            onClick={() => void resendWelcome(m)}
                          >
                            {busyId === m._id ? "Sending…" : "Resend welcome"}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busyId === m._id}
                            onClick={() => void cancel(m)}
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>

      {confirmDialog}
      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-[var(--accent)]">One-off tools</summary>
        <div className="mt-4"><ObiesImportPanel onDone={() => void load()} /></div>
      </details>
    </div>
  );
}
