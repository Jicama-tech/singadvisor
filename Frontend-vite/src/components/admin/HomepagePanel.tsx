import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminFetch";
import { DEFAULT_HOME_CONFIG, type HomeConfig } from "@/lib/homeConfig";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/admin/AdminUI";
import { AboutImageField } from "@/components/admin/AboutImageField";
import { DEFAULT_OFFERINGS, mergeOfferings, type Offering, type OfferingEdit } from "@/lib/offerings";

/** What the form edits for one row: the words as they will show (the site's own wording until changed). */
type Row = { key: string; label: string; show: boolean; eyebrow: string; title: string; body: string; points: string; cta: string; href: string; image: string };

/** Every row with its saved edit laid over the site's wording, hidden ones included so they can be switched back on. */
function rowsFrom(edits: OfferingEdit[] | undefined): Row[] {
  return DEFAULT_OFFERINGS.map((d) => {
    const shown = mergeOfferings(edits?.map((e) => ({ ...e, show: true }))).find((o) => o.key === d.key) as Offering;
    const e = edits?.find((x) => x.key === d.key);
    return { key: d.key, label: d.eyebrow, show: e?.show !== false, eyebrow: shown.eyebrow, title: shown.title, body: shown.body, points: shown.points.join("\n"), cta: shown.cta, href: shown.href, image: shown.image };
  });
}

/** Only what differs from the site's own wording is saved, so a cleared box simply goes back to it. */
function editsFrom(rows: Row[]): OfferingEdit[] {
  return rows.map((r) => {
    const d = DEFAULT_OFFERINGS.find((x) => x.key === r.key) as Offering;
    const same = (a: string, b: string) => (a.trim() === b ? "" : a.trim());
    const points = r.points.split("\n").map((p) => p.trim()).filter(Boolean);
    return {
      key: r.key, show: r.show, eyebrow: same(r.eyebrow, d.eyebrow), title: same(r.title, d.title), body: same(r.body, d.body),
      points: points.join("\n") === d.points.join("\n") ? [] : points, cta: same(r.cta, d.cta), href: same(r.href, d.href), image: same(r.image, d.image),
    };
  });
}

const inputCls = "w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3 py-2 text-sm";
function TextField({ label, value, onChange, rows, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {rows ? <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} /> : <input value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />}
      {hint && <span className="mt-1 block text-xs text-[var(--text-muted)]">{hint}</span>}
    </label>
  );
}

/**
 * Settings -> Homepage: what the public homepage shows that is not a landing
 * section — the hero photos, the daily tips, and Mr Venkat's consultation
 * hours — plus the consultation requests visitors have made.
 */

const hourLabel = (h: number) => `${h > 12 ? h - 12 : h}${h >= 12 ? "pm" : "am"}`;

type Consultation = {
  _id: string;
  date: string;
  hour: number;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  status: "pending" | "confirmed" | "cancelled";
};

export function HomepagePanel({ onMessage, onError }: { onMessage: (m: string) => void; onError: (m: string) => void }) {
  const [cfg, setCfg] = useState<HomeConfig>(DEFAULT_HOME_CONFIG);
  const [tipsText, setTipsText] = useState("");
  const [rows, setRows] = useState<Row[]>(() => rowsFrom(undefined));
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bookings, setBookings] = useState<Consultation[] | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [c, b] = await Promise.all([
          fetch(`${__API_URL__}/homepage/config`).then((r) => r.json() as Promise<HomeConfig>),
          adminFetch(`${__API_URL__}/consultations`).then((r) => (r.ok ? (r.json() as Promise<Consultation[]>) : [])),
        ]);
        setCfg({ ...DEFAULT_HOME_CONFIG, ...c });
        setTipsText((c.tips ?? []).join("\n"));
        setRows(rowsFrom(c.offerings));
        setBookings(b);
      } catch {
        onError("Could not load the homepage settings.");
      } finally {
        setLoaded(true);
      }
    })();
  }, [onError]);

  async function save() {
    setSaving(true);
    try {
      const res = await adminFetch(`${__API_URL__}/homepage/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tips: tipsText.split("\n").map((t) => t.trim()).filter(Boolean),
          chatEnabled: cfg.chatEnabled,
          offerings: editsFrom(rows),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        throw new Error((Array.isArray(body?.message) ? body?.message[0] : body?.message) || "Could not save.");
      }
      const saved = { ...DEFAULT_HOME_CONFIG, ...((await res.json()) as HomeConfig) };
      setCfg(saved);
      setRows(rowsFrom(saved.offerings));
      onMessage("Homepage settings saved.");
    } catch (e) {
      onError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(b: Consultation, status: Consultation["status"]) {
    const res = await adminFetch(`${__API_URL__}/consultations/${b._id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) setBookings((cur) => (cur ?? []).map((x) => (x._id === b._id ? { ...x, status } : x)));
    else onError("Could not update that request.");
  }

  if (!loaded) return <Panel className="p-6"><p className="text-sm text-[var(--text-muted)]">Loading…</p></Panel>;

  return (
    <div className="flex flex-col gap-6">
      <Panel className="p-6">
        <h2 className="text-lg">Chat assistant</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">The floating “Ask SingAdvisor” button on every public page. Off hides the button and stops the assistant answering.</p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={cfg.chatEnabled} onChange={(e) => setCfg((c) => ({ ...c, chatEnabled: e.target.checked }))} className="h-4 w-4 accent-[var(--accent)]" />
          Show the chat assistant
        </label>
      </Panel>

      <Panel className="p-6">
        <h2 className="text-lg">Tip of the day</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">One per line. The strip along the bottom of the homepage hero scrolls a different one each day, cycling through the list. Leave empty to use the built-in tips.</p>
        <textarea value={tipsText} onChange={(e) => setTipsText(e.target.value)} rows={7} className="mt-3 w-full rounded-xl border border-[var(--border-strong)] bg-transparent p-3 text-sm" aria-label="Tips, one per line" />
      </Panel>

      <Panel className="p-6">
        <h2 className="text-lg">Everything in one place</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          The rows of pictures and descriptions on the homepage. The first has its picture on the right, the next on the left, and so on. Change any words or picture and save. Clear a box to put the original wording back. Switch a row off to hide it.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          {rows.map((r, i) => {
            const set = (patch: Partial<Row>) => setRows((cur) => cur.map((x, k) => (k === i ? { ...x, ...patch } : x)));
            return (
              <details key={r.key} className="rounded-xl border border-[var(--border-subtle)]" open={i === 0}>
                <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium">
                  <span>{i + 1}. {r.label}{!r.show && <span className="ml-2 rounded-full bg-[var(--surface-sunken)] px-2 py-0.5 text-xs font-normal">hidden</span>}</span>
                </summary>
                <div className="grid gap-4 border-t border-[var(--border-subtle)] p-4 md:grid-cols-2">
                  <label className="md:col-span-2 inline-flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={r.show} onChange={(e) => set({ show: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
                    Show this row on the homepage
                  </label>
                  <TextField label="Small heading above the title" value={r.eyebrow} onChange={(v) => set({ eyebrow: v })} />
                  <TextField label="Title" value={r.title} onChange={(v) => set({ title: v })} />
                  <div className="md:col-span-2"><TextField label="Description" rows={3} value={r.body} onChange={(v) => set({ body: v })} /></div>
                  <div className="md:col-span-2"><TextField label="Tick points" rows={4} value={r.points} onChange={(v) => set({ points: v })} hint="One per line. Up to 6." /></div>
                  <TextField label="Button label" value={r.cta} onChange={(v) => set({ cta: v })} />
                  <TextField label="Button link" value={r.href} onChange={(v) => set({ href: v })} hint="A page on this site, like /events, or a full https:// address." />
                  <div className="md:col-span-2"><AboutImageField label="Picture" aspect={4 / 3} value={r.image} onChange={(v) => set({ image: v })} /></div>
                </div>
              </details>
            );
          })}
        </div>
      </Panel>

      <div><Button type="button" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save homepage settings"}</Button></div>

      {bookings && bookings.length > 0 && (
      <Panel className="p-6">
        <h2 className="text-lg">Earlier consultation requests</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Booking is switched off on the site; these are the requests received before that.</p>
          <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
            {bookings.map((b) => (
              <li key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{b.date} · {hourLabel(b.hour)} <span className="ml-2 rounded-full bg-[var(--surface-sunken)] px-2 py-0.5 text-xs">{b.status}</span></p>
                  <p className="text-[var(--text-secondary)]">{b.name} · <a href={`mailto:${b.email}`} className="hover:text-[var(--accent)]">{b.email}</a>{b.phone ? ` · ${b.phone}` : ""}</p>
                  {b.topic && <p className="text-[var(--text-muted)]">{b.topic}</p>}
                </div>
                <div className="flex gap-2">
                  {b.status !== "confirmed" && <Button type="button" size="sm" onClick={() => void setStatus(b, "confirmed")}>Confirm</Button>}
                  {b.status !== "cancelled" && <Button type="button" size="sm" variant="secondary" onClick={() => void setStatus(b, "cancelled")}>Cancel</Button>}
                </div>
              </li>
            ))}
          </ul>
      </Panel>
      )}
    </div>
  );
}
