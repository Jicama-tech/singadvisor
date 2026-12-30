import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { adminFetch } from "@/lib/adminFetch";
import { PageHeading, Panel } from "@/components/admin/AdminUI";
import { Field, Input, Select } from "@/components/ui/Field";
import { PhoneField } from "@/components/ui/PhoneField";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { OperatorsPanel } from "@/components/admin/OperatorsPanel";
import { WhatsappPanel } from "@/components/admin/WhatsappPanel";
import { ProfilePanel } from "@/components/admin/ProfilePanel";
import { HomepagePanel } from "@/components/admin/HomepagePanel";
import { AboutPanel } from "@/components/admin/AboutPanel";
import { QrLinksPanel } from "@/components/admin/QrLinksPanel";

/**
 * The single Settings tab (main sidebar). Three sections:
 * - Payments: PayNow identity (company name + UEN/mobile, preview QR) and
 *   Razorpay keys (secrets reveal-style, never echoed after save).
 * - Email: the per-organizer SMTP config on eventsh (ticket emails are
 *   generated and sent BY eventsh, so this config lives there) — managed
 *   through the Backend's /eventsh/* proxy.
 * - Billing: read-only events/tickets/revenue snapshot.
 */

type SettingsView = {
  companyName: string;
  companyUEN: string;
  uenVerified: boolean;
  uenDetails: {
    entityName?: string;
    status?: string;
    entityType?: string;
    issueDate?: string;
    agency?: string;
    address?: string;
  } | null;
  uenVerifiedAt: string | null;
  payNowMobile: string;
  paynowEnabled: boolean;
  razorpayEnabled: boolean;
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  paynowPayeeConfigured: boolean;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  contactEmailEnabled: boolean;
  contactEmail: string;
  contactPhoneEnabled: boolean;
  contactPhone: string;
  officeAddressEnabled: boolean;
  officeAddress: string;
  contactEmailNote: string;
  contactPhoneNote: string;
  whatsappNote: string;
  officeAddressNote: string;
  about?: Partial<Record<string, string>>;
};

type EmailConfig = {
  enabled: boolean;
  fromName: string;
  fromEmail: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  hasPassword?: boolean;
};

/** SingAdvisor's own mailbox on the jicama mailcow server — the only host
 * singadvisor.com's SPF lets send as the domain. Pre-fills an email config
 * that has never been set, so turning it on is: tick, paste the mailbox's app
 * password, save. The password is never pre-filled. */
const OWN_MAILBOX = {
  fromName: "SingAdvisor",
  address: "noreply@singadvisor.com",
  host: "mail.jicama.tech",
} as const;

type OverviewStats = {
  events: number;
  ticketsSold: number;
  revenue: number;
  revenueCurrency: string;
};

const ORGANIZER_ID = __EVENTSH_ORGANIZER_ID__;

/** One labelled fact from the ACRA record. Omitted entirely when the register
 * has nothing for it, rather than printing a label against a dash. */
function UenRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="shrink-0 text-[var(--text-muted)] sm:w-32">{label}</dt>
      <dd className="min-w-0 break-words text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}

export default function AdminSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SettingsView | null>(null);
  /** The UEN box is controlled, so the Verify button can send what is on
   * screen rather than what was last saved. */
  const [uen, setUen] = useState("");
  const [verifyingUen, setVerifyingUen] = useState(false);
  const [uenMsg, setUenMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingPayments, setSavingPayments] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [email, setEmail] = useState<EmailConfig | null>(null);
  const [emailUnavailable, setEmailUnavailable] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testRecipient, setTestRecipient] = useState("");
  const [previewQr, setPreviewQr] = useState("");

  const [stats, setStats] = useState<OverviewStats | null>(null);

  // Controlled (unlike the other checkboxes here) because the fields below
  // each one only make sense to show once the toggle is actually on.
  const [whatsappOn, setWhatsappOn] = useState(false);
  const [contactEmailOn, setContactEmailOn] = useState(false);
  const [contactPhoneOn, setContactPhoneOn] = useState(false);
  const [officeAddressOn, setOfficeAddressOn] = useState(false);
  const [savingContact, setSavingContact] = useState(false);

  const load = useCallback(async () => {
    try {
      const [sRes, eRes, oRes] = await Promise.all([
        adminFetch(`${__API_URL__}/settings`),
        adminFetch(`${__API_URL__}/eventsh/organizers/${ORGANIZER_ID}/email-config`),
        adminFetch(`${__API_URL__}/admin/overview-stats`),
      ]);
      if (sRes.ok) setSettings((await sRes.json()) as SettingsView);
      if (eRes.ok) {
        const body = (await eRes.json()) as { data?: EmailConfig } | EmailConfig;
        setEmail(((body as { data?: EmailConfig }).data ?? body) as EmailConfig);
      } else {
        setEmailUnavailable(true);
      }
      if (oRes.ok) {
        const o = (await oRes.json()) as OverviewStats & { revenue: number };
        setStats({ events: o.events, ticketsSold: o.ticketsSold, revenue: o.revenue, revenueCurrency: o.revenueCurrency });
      }
    } catch {
      /* sections render their own unavailable states */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Whatever the server says the UEN is, including after a verification
  // rewrote it to ACRA's own casing.
  useEffect(() => {
    if (settings) setUen(settings.companyUEN ?? "");
  }, [settings]);

  useEffect(() => {
    if (!settings) return;
    setWhatsappOn(settings.whatsappEnabled);
    setContactEmailOn(settings.contactEmailEnabled);
    setContactPhoneOn(settings.contactPhoneEnabled);
    setOfficeAddressOn(settings.officeAddressEnabled);
  }, [settings]);

  if (!user) return null;

  async function savePayments(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const companyName = String(fd.get("companyName") ?? "");
    const companyUEN = String(fd.get("companyUEN") ?? "");
    const payNowMobile = String(fd.get("payNowMobile") ?? "");
    const paynowEnabled = fd.get("paynowEnabled") === "on";
    const razorpayEnabled = fd.get("razorpayEnabled") === "on";
    const razorpayKeyId = String(fd.get("razorpayKeyId") ?? "");
    const razorpayKeySecret = String(fd.get("razorpayKeySecret") ?? "");
    const razorpayWebhookSecret = String(fd.get("razorpayWebhookSecret") ?? "");

    setSavingPayments(true);
    setError("");
    setMessage("");
    try {
      const res = await adminFetch(`${__API_URL__}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          companyUEN,
          payNowMobile,
          paynowEnabled,
          razorpayEnabled,
          razorpayKeyId,
          ...(razorpayKeySecret ? { razorpayKeySecret } : {}),
          ...(razorpayWebhookSecret ? { razorpayWebhookSecret } : {}),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const m = body?.message;
        throw new Error(Array.isArray(m) ? m.join(" ") : m || "Could not save settings.");
      }
      setSettings((await res.json()) as SettingsView);
      setMessage("Payment settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSavingPayments(false);
    }
  }

  async function saveContact(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSavingContact(true);
    setError("");
    setMessage("");
    try {
      const res = await adminFetch(`${__API_URL__}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsappEnabled: whatsappOn,
          whatsappNumber: whatsappOn ? String(fd.get("whatsappNumber") ?? "") : "",
          contactEmailEnabled: contactEmailOn,
          contactEmail: contactEmailOn ? String(fd.get("contactEmail") ?? "") : "",
          contactPhoneEnabled: contactPhoneOn,
          contactPhone: contactPhoneOn ? String(fd.get("contactPhone") ?? "") : "",
          officeAddressEnabled: officeAddressOn,
          officeAddress: officeAddressOn ? String(fd.get("officeAddress") ?? "") : "",
          // Notes are kept even when their channel is switched off — turning a
          // channel back on should not have silently thrown away its caption.
          contactEmailNote: String(fd.get("contactEmailNote") ?? ""),
          contactPhoneNote: String(fd.get("contactPhoneNote") ?? ""),
          whatsappNote: String(fd.get("whatsappNote") ?? ""),
          officeAddressNote: String(fd.get("officeAddressNote") ?? ""),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const m = body?.message;
        throw new Error(Array.isArray(m) ? m.join(" ") : m || "Could not save contact settings.");
      }
      setSettings((await res.json()) as SettingsView);
      setMessage("Contact settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save contact settings.");
    } finally {
      setSavingContact(false);
    }
  }

  /**
   * Check the UEN against ACRA.
   *
   * The result is rendered from `settings`, not from local state, because the
   * server is what stored it — reading it back means the panel shows what was
   * actually saved rather than what this tab happens to remember.
   */
  async function verifyUen() {
    setVerifyingUen(true);
    setUenMsg(null);
    try {
      const res = await adminFetch(`${__API_URL__}/settings/verify-uen`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ uen: uen.trim() }),
      });
      const data = (await res.json().catch(() => null)) as
        | { found?: boolean; reason?: string; details?: { entityName?: string }; message?: string }
        | null;
      if (!res.ok) {
        setUenMsg({ ok: false, text: data?.message ?? "That check could not be run." });
        return;
      }
      if (!data?.found) {
        setUenMsg({ ok: false, text: data?.reason ?? "That UEN could not be verified." });
      } else {
        setUenMsg({
          ok: true,
          text: `Verified — ${data.details?.entityName ?? uen} is registered with ACRA.`,
        });
      }
      await load();
    } catch {
      setUenMsg({ ok: false, text: "Could not reach the server." });
    } finally {
      setVerifyingUen(false);
    }
  }

  async function loadPreviewQr() {
    setError("");
    setPreviewQr("");
    try {
      const res = await adminFetch(`${__API_URL__}/paynow/preview-qr?amount=1`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "Could not generate the preview QR.");
      }
      const { qr } = (await res.json()) as { qr: string };
      setPreviewQr(qr);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the preview QR.");
    }
  }

  async function saveEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      enabled: fd.get("enabled") === "on",
      fromName: String(fd.get("fromName") ?? ""),
      fromEmail: String(fd.get("fromEmail") ?? ""),
      smtpHost: String(fd.get("smtpHost") ?? ""),
      smtpPort: Number(fd.get("smtpPort") ?? 465),
      smtpSecure: fd.get("smtpSecure") === "on",
      smtpUser: String(fd.get("smtpUser") ?? ""),
    };
    const smtpPass = String(fd.get("smtpPass") ?? "");
    if (smtpPass) body.smtpPass = smtpPass; // blank = keep existing (eventsh convention)

    setSavingEmail(true);
    setError("");
    try {
      const res = await adminFetch(`${__API_URL__}/eventsh/organizers/${ORGANIZER_ID}/email-config`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => null);
        throw new Error(b?.message || "Could not save email settings.");
      }
      await load();
      setMessage("Email settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save email settings.");
    } finally {
      setSavingEmail(false);
    }
  }

  async function testEmail() {
    setTestingEmail(true);
    setError("");
    setMessage("");
    try {
      const res = await adminFetch(`${__API_URL__}/eventsh/organizers/${ORGANIZER_ID}/email-config/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testRecipient }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => null);
        throw new Error(b?.message || "Test email failed.");
      }
      setMessage("Test email sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test email failed.");
    } finally {
      setTestingEmail(false);
    }
  }

  const formatRevenue = (minor: number, currency: string) => {
    const amount = minor / 100;
    if (currency === "SGD") return `S$${amount.toLocaleString("en-SG", { minimumFractionDigits: 2 })}`;
    return `${currency} ${amount.toLocaleString()}`;
  };

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeading
        title="Settings"
        description="Payments, email, contact details, the About page, and what the platform can see."
      />

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-on-soft)]">
          {message}
        </p>
      )}

      {/* ---- Settings sub-tabs (eventsh's organizer Settings structure:
         Profile / Payments / Email / Operators — Subscription & Membership
         are eventsh-platform concepts that don't apply to SingAdvisor) ---- */}
      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
          <TabsTrigger value="homepage">Homepage</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="sharing">Sharing</TabsTrigger>
          <TabsTrigger value="operators">Operators</TabsTrigger>
        </TabsList>

      <TabsContent value="payments">
      <Panel className="p-6">
        <h2 className="text-lg">Payments</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          The PayNow QR carries this company identity; buyers scan it with any Singapore banking app.
        </p>
        {!settings && (
          <p className="mt-4 text-sm text-[var(--text-muted)]">Loading…</p>
        )}
        {settings && <form onSubmit={savePayments} className="mt-5 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" htmlFor="s-company" hint="Shown as the payee on the QR">
              <Input id="s-company" name="companyName" defaultValue={settings?.companyName} />
            </Field>
            {/* The UEN, with a check against ACRA's public register beside
                it. Verifying SAVES — the admin asked about one number and the
                answer belongs to that number, so it is not left waiting on a
                later press of Save that might carry a different one. */}
            <Field
              label="Company UEN"
              htmlFor="s-uen"
              hint="e.g. 202012345K, 12345678A or T08LL1234K"
            >
              <div className="flex gap-2">
                <Input
                  id="s-uen"
                  name="companyUEN"
                  value={uen}
                  onChange={(e) => setUen(e.target.value.toUpperCase())}
                  placeholder="202012345K"
                  className="min-w-0 flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={verifyingUen || !uen.trim()}
                  onClick={() => void verifyUen()}
                >
                  {verifyingUen ? "Checking…" : "Verify"}
                </Button>
              </div>
            </Field>
            {/* What ACRA says about this number, once it has been checked.
                Rendered from the saved settings rather than the last click, so
                it survives a reload and cannot outlive the UEN it describes —
                changing the number clears it server-side. */}
            {(settings.uenVerified || uenMsg) && (
              <div className="sm:col-span-2">
                {uenMsg && (
                  <p
                    role="status"
                    className={`text-sm ${
                      uenMsg.ok
                        ? "text-[var(--text-secondary)]"
                        : "font-medium text-red-600 dark:text-red-400"
                    }`}
                  >
                    {uenMsg.text}
                  </p>
                )}
                {settings.uenVerified && settings.uenDetails && (
                  <div className="mt-2 rounded-xl border border-[var(--border-subtle)] surface-sunken p-4 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="success">Verified with ACRA</Badge>
                      {settings.uenVerifiedAt && (
                        <span className="text-xs text-[var(--text-muted)]">
                          checked {formatDate(settings.uenVerifiedAt)}
                        </span>
                      )}
                    </div>
                    <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                      <UenRow label="Registered name" value={settings.uenDetails.entityName} />
                      <UenRow label="Status" value={settings.uenDetails.status} />
                      <UenRow label="Entity type" value={settings.uenDetails.entityType} />
                      <UenRow label="Issued" value={settings.uenDetails.issueDate} />
                      <UenRow label="Address" value={settings.uenDetails.address} />
                      <UenRow label="Registry" value={settings.uenDetails.agency} />
                    </dl>
                    <p className="mt-3 text-xs text-[var(--text-muted)]">
                      This confirms the number is in the public register under that name. It does
                      not verify who is using it.
                    </p>
                  </div>
                )}
              </div>
            )}

            <PhoneField
              name="payNowMobile"
              label="PayNow mobile (fallback)"
              hint="Used only when no UEN is set"
              defaultValue={settings?.payNowMobile}
            />
            <div className="flex items-end gap-2">
              <Button type="button" variant="secondary" onClick={loadPreviewQr}>
                <Icon name="scan" size={15} />
                Preview QR
              </Button>
            </div>
          </div>

          {previewQr && (
            <div className="flex items-center gap-4 rounded-xl bg-[var(--surface-sunken)] p-4">
              <img src={previewQr} alt="PayNow preview" className="h-32 w-32 rounded-lg bg-white p-1" />
              <p className="text-sm text-[var(--text-secondary)]">
                Scan with your banking app — it should show the company name and S$1.00.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="paynowEnabled" defaultChecked={settings?.paynowEnabled} className="h-4 w-4 accent-[var(--accent)]" />
              Accept PayNow
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="razorpayEnabled" defaultChecked={settings?.razorpayEnabled} className="h-4 w-4 accent-[var(--accent)]" />
              Accept card / UPI payments (Razorpay)
            </label>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] p-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Razorpay</h3>
              {settings?.razorpayConfigured ? (
                <Badge tone="success">Configured</Badge>
              ) : (
                <Badge tone="neutral">Not configured</Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Keys come from dashboard.razorpay.com (test keys start with rzp_test_). Secrets are stored encrypted and never shown again after saving.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Key ID" htmlFor="s-rkid">
                <Input id="s-rkid" name="razorpayKeyId" defaultValue={settings?.razorpayKeyId} placeholder="rzp_live_…" />
              </Field>
              <Field label="Key secret" htmlFor="s-rks">
                <Input id="s-rks" name="razorpayKeySecret" type="password" autoComplete="new-password" placeholder={settings?.razorpayConfigured ? "•••••• (leave blank to keep)" : ""} />
              </Field>
              <Field label="Webhook secret" htmlFor="s-rkws">
                <Input id="s-rkws" name="razorpayWebhookSecret" type="password" autoComplete="new-password" placeholder={settings?.razorpayConfigured ? "•••••• (leave blank to keep)" : ""} />
              </Field>
            </div>
          </div>

          <div>
            <Button type="submit" disabled={savingPayments}>
              {savingPayments ? "Saving…" : "Save payment settings"}
            </Button>
          </div>
        </form>}
      </Panel>

      {/* ---- Billing ------------------------------------------------------- */}
      <Panel className="p-6">
        <h2 className="text-lg">Billing snapshot</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          What the event platform reports about this account — the same figures its Super Admin sees.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          <div className="rounded-xl bg-[var(--surface-sunken)] p-4">
            <p className="text-2xl font-semibold text-[var(--text-primary)]">{stats?.events ?? "—"}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Events</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-sunken)] p-4">
            <p className="text-2xl font-semibold text-[var(--text-primary)]">{stats?.ticketsSold ?? "—"}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Tickets sold</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-sunken)] p-4">
            <p className="text-2xl font-semibold text-[var(--text-primary)]">
              {stats ? formatRevenue(stats.revenue, stats.revenueCurrency) : "—"}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Ticket revenue</p>
          </div>
        </div>
      </Panel>
      </TabsContent>

      {/* ---- Email --------------------------------------------------------- */}
      <TabsContent value="email">
      <Panel className="p-6">
        <h2 className="text-lg">Email</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Ticket, booking, sponsor and speaker emails (with the QR PDF) are generated and sent by the event platform — this tells it to send them through SingAdvisor's own mailbox, noreply@singadvisor.com on mail.jicama.tech, using that mailbox's SMTP app password. Left disabled, they go out from the platform's default sender.
        </p>
        {emailUnavailable ? (
          <p className="mt-4 text-sm text-[var(--text-muted)]">Email settings are temporarily unavailable — please try again later.</p>
        ) : !email ? (
          <p className="mt-4 text-sm text-[var(--text-muted)]">Loading…</p>
        ) : (
          <form onSubmit={saveEmail} className="mt-5 flex flex-col gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="enabled" defaultChecked={email?.enabled} className="h-4 w-4 accent-[var(--accent)]" />
              Send from my own SMTP server
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="From name" htmlFor="e-fromname">
                <Input id="e-fromname" name="fromName" defaultValue={email?.fromName || OWN_MAILBOX.fromName} />
              </Field>
              <Field label="From email" htmlFor="e-fromemail">
                <Input id="e-fromemail" name="fromEmail" type="email" defaultValue={email?.fromEmail || OWN_MAILBOX.address} />
              </Field>
              <Field label="SMTP host" htmlFor="e-host">
                <Input id="e-host" name="smtpHost" defaultValue={email?.smtpHost || OWN_MAILBOX.host} />
              </Field>
              <Field label="SMTP port" htmlFor="e-port">
                <Input id="e-port" name="smtpPort" type="number" defaultValue={email?.smtpPort ?? 465} />
              </Field>
              <Field label="SMTP user" htmlFor="e-user">
                <Input id="e-user" name="smtpUser" defaultValue={email?.smtpUser || OWN_MAILBOX.address} />
              </Field>
              <Field label="SMTP password" htmlFor="e-pass">
                <Input
                  id="e-pass"
                  name="smtpPass"
                  type="password"
                  autoComplete="new-password"
                  placeholder={email?.hasPassword ? "•••••• (leave blank to keep)" : ""}
                />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="smtpSecure"
                // Unset means never configured: follow the port, as eventsh's
                // own sender does. The form defaults the port to 465, and 465
                // with SSL off makes the connection hang instead of failing.
                defaultChecked={email?.smtpSecure ?? (email?.smtpPort ?? 465) === 465}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Use SSL (smtpSecure)
            </label>

            <div className="flex flex-wrap items-end gap-3">
              <Button type="submit" disabled={savingEmail}>
                {savingEmail ? "Saving…" : "Save email settings"}
              </Button>
              <Field label="Test recipient" htmlFor="e-testto" className="min-w-56 flex-1">
                <Input
                  id="e-testto"
                  type="email"
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder="you@company.com"
                />
              </Field>
              <Button type="button" variant="secondary" onClick={testEmail} disabled={testingEmail || !testRecipient}>
                {testingEmail ? "Sending…" : "Send test"}
              </Button>
            </div>
          </form>
        )}
      </Panel>
      </TabsContent>

      {/* ---- Contact --------------------------------------------------------
         The site's own public contact channels — the floating "Chat on
         WhatsApp" button and the contact email shown in the Footer/Contact
         page. Independent of Profile (eventsh organizer identity) and Email
         (SMTP send-from config) above. Off by default; each field only
         shows once its own toggle is on. */}
      <TabsContent value="contact">
      <Panel className="p-6">
        <h2 className="text-lg">Contact</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Every channel the public Contact page and the footer show. Each one is
          off until you fill it in; the note under it is the small line of text
          shown beneath the value, and falls back to the page&apos;s own wording
          when left blank.
        </p>
        {!settings && (
          <p className="mt-4 text-sm text-[var(--text-muted)]">Loading…</p>
        )}
        {settings && (
          <form onSubmit={saveContact} className="mt-5 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={whatsappOn}
                  onChange={(e) => setWhatsappOn(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show the WhatsApp chat button on the site
              </label>
              {whatsappOn && (
                <>
                  <PhoneField
                    name="whatsappNumber"
                    label="WhatsApp number"
                    hint="Where the floating button's chat opens to."
                    defaultValue={settings.whatsappNumber}
                    required
                  />
                  <Field label="Note" htmlFor="s-whatsapp-note" hint="Shown under WhatsApp on the Contact page.">
                    <Input
                      id="s-whatsapp-note"
                      name="whatsappNote"
                      defaultValue={settings.whatsappNote}
                      placeholder="Usually the fastest way to reach us."
                      className="max-w-md"
                    />
                  </Field>
                </>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={contactEmailOn}
                  onChange={(e) => setContactEmailOn(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show a contact email on the site
              </label>
              {contactEmailOn && (
                <>
                  <Field label="Contact email" htmlFor="s-contact-email" hint="Shown in the footer and Contact page.">
                    <Input
                      id="s-contact-email"
                      name="contactEmail"
                      type="email"
                      required
                      defaultValue={settings.contactEmail}
                      placeholder="hello@singadvisor.com"
                      className="max-w-sm"
                    />
                  </Field>
                  <Field label="Note" htmlFor="s-contact-email-note" hint="Shown under the email on the Contact page.">
                    <Input
                      id="s-contact-email-note"
                      name="contactEmailNote"
                      defaultValue={settings.contactEmailNote}
                      placeholder="We reply within one working day."
                      className="max-w-md"
                    />
                  </Field>
                </>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={contactPhoneOn}
                  onChange={(e) => setContactPhoneOn(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show a contact phone number on the site
              </label>
              {contactPhoneOn && (
                <>
                  <PhoneField
                    name="contactPhone"
                    label="Contact number"
                    hint="Shown on the Contact page, and dialable on a phone."
                    defaultValue={settings.contactPhone}
                    required
                  />
                  <Field label="Note" htmlFor="s-contact-phone-note" hint="Opening hours, or when you answer.">
                    <Input
                      id="s-contact-phone-note"
                      name="contactPhoneNote"
                      defaultValue={settings.contactPhoneNote}
                      placeholder="Weekdays, 9am - 6pm SGT."
                      className="max-w-md"
                    />
                  </Field>
                </>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={officeAddressOn}
                  onChange={(e) => setOfficeAddressOn(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show an office address on the site
              </label>
              {officeAddressOn && (
                <>
                  <Field label="Office address" htmlFor="s-office-address" hint="Shown on the Contact page and in the footer.">
                    <Input
                      id="s-office-address"
                      name="officeAddress"
                      required
                      defaultValue={settings.officeAddress}
                      placeholder="2 Kallang Avenue, #08-16, CT Hub, Singapore 339407"
                      className="max-w-md"
                    />
                  </Field>
                  <Field label="Note" htmlFor="s-office-address-note" hint="Visiting instructions, if any.">
                    <Input
                      id="s-office-address-note"
                      name="officeAddressNote"
                      defaultValue={settings.officeAddressNote}
                      placeholder="Visits by appointment."
                      className="max-w-md"
                    />
                  </Field>
                </>
              )}
            </div>

            <div>
              <Button type="submit" disabled={savingContact}>
                {savingContact ? "Saving…" : "Save contact settings"}
              </Button>
            </div>
          </form>
        )}
      </Panel>
      </TabsContent>

      {/* ---- Operators ----------------------------------------------------- */}
      {/* WhatsApp MESSAGING — the linked-device session that sends as a real
          number. Deliberately its own tab rather than a field under Contact:
          the "Chat on WhatsApp" button there is a link with no session behind
          it, and putting a pairing credential next to it invites somebody to
          assume one switch controls both. */}
      <TabsContent value="whatsapp">
        <Panel className="p-6">
          <h2 className="text-lg">WhatsApp messaging</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Link a phone once, and the site can send WhatsApp messages from that number —
            announcements and campaigns from the WhatsApp tab in the sidebar. This is separate
            from the &ldquo;Chat on WhatsApp&rdquo; button under Contact, which is only a link.
          </p>
          <WhatsappPanel />
        </Panel>
      </TabsContent>

      {/* ---- About: the public About page's copy -------------------------- */}
      <TabsContent value="about">
        {settings ? (
          <AboutPanel
            about={settings.about}
            onSaved={(s) => setSettings((cur) => (cur ? { ...cur, ...s } : cur))}
            onMessage={setMessage}
            onError={setError}
          />
        ) : (
          <Panel className="p-6">
            <p className="text-sm text-[var(--text-muted)]">Loading…</p>
          </Panel>
        )}
      </TabsContent>

      <TabsContent value="homepage">
        <HomepagePanel onMessage={setMessage} onError={setError} />
      </TabsContent>

      <TabsContent value="sharing">
        <Panel className="p-6">
          <h2 className="text-lg">Sharing: QR codes</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Paste any link and get a QR code with the SingAdvisor logo in the middle, ready to print or share. The code opens a short
            SingAdvisor address that forwards to your link, so you can change the link later without reprinting, turn a code off, and see how many times it was scanned.
          </p>
          <div className="mt-5"><QrLinksPanel onMessage={setMessage} onError={setError} /></div>
        </Panel>
      </TabsContent>

      <TabsContent value="operators">
        <OperatorsPanel />
      </TabsContent>

      {/* ---- Profile ------------------------------------------------------- */}
      <TabsContent value="profile">
        <ProfilePanel
          name={user.name}
          email={user.email}
          onMessage={setMessage}
          onError={setError}
        />
      </TabsContent>

      </Tabs>
    </div>
  );
}
