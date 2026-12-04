import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminFetch";
import { DEFAULT_HOME_CONFIG, type HomeConfig } from "@/lib/homeConfig";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/admin/AdminUI";
import { cn } from "@/lib/utils";

/**
 * Settings -> Homepage: what the public homepage shows that is not a landing
 * section — the hero photos, the daily tips, and Mr Venkat's consultation
 * hours — plus the consultation requests visitors have made.
 */

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8); // 8am - 7pm start times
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
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dayOff, setDayOff] = useState("");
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
          weeklyHours: cfg.weeklyHours,
          daysOff: cfg.daysOff,
          windowDays: cfg.windowDays,
          chatEnabled: cfg.chatEnabled,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        throw new Error((Array.isArray(body?.message) ? body?.message[0] : body?.message) || "Could not save.");
      }
      setCfg({ ...DEFAULT_HOME_CONFIG, ...((await res.json()) as HomeConfig) });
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

  const toggleHour = (day: number, h: number) =>
    setCfg((c) => ({
      ...c,
      weeklyHours: c.weeklyHours.map((hrs, i) => (i !== day ? hrs : hrs.includes(h) ? hrs.filter((x) => x !== h) : [...hrs, h].sort((a, b) => a - b))),
    }));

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
        <h2 className="text-lg">Tip of the day bar</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">One per line. The bar across the top of every page shows a different one each day, cycling through the list. Leave empty to use the built-in tips.</p>
        <textarea value={tipsText} onChange={(e) => setTipsText(e.target.value)} rows={7} className="mt-3 w-full rounded-xl border border-[var(--border-strong)] bg-transparent p-3 text-sm" aria-label="Tips, one per line" />
      </Panel>

      <Panel className="p-6">
        <h2 className="text-lg">Consultation hours</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Start times (Singapore time) visitors can request with Mr Venkat. Each is a one-hour slot; a slot someone has requested disappears for everyone else.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr><th className="py-1 pr-3 text-left font-medium" />{HOURS.map((h) => <th key={h} className="px-1 py-1 text-center text-xs font-normal text-[var(--text-muted)]">{hourLabel(h)}</th>)}</tr></thead>
            <tbody>
              {DAYS.map((d, di) => (
                <tr key={d}>
                  <td className="py-1 pr-3">{d}</td>
                  {HOURS.map((h) => (
                    <td key={h} className="px-1 py-1 text-center">
                      <button type="button" onClick={() => toggleHour(di, h)} aria-pressed={cfg.weeklyHours[di]?.includes(h)} aria-label={`${d} ${hourLabel(h)}`} className={cn("h-7 w-9 rounded-md border text-xs transition-colors", cfg.weeklyHours[di]?.includes(h) ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border-subtle)] hover:border-[var(--accent)]")}>
                        {cfg.weeklyHours[di]?.includes(h) ? "✓" : ""}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium">Days off</p>
            <div className="mt-2 flex gap-2">
              <input type="date" value={dayOff} onChange={(e) => setDayOff(e.target.value)} className="h-10 rounded-lg border border-[var(--border-strong)] bg-transparent px-2 text-sm" aria-label="Day off" />
              <Button type="button" size="sm" variant="secondary" disabled={!dayOff} onClick={() => { setCfg((c) => ({ ...c, daysOff: [...new Set([...c.daysOff, dayOff])].sort() })); setDayOff(""); }}>Add</Button>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {cfg.daysOff.map((d) => (
                <li key={d} className="flex items-center gap-1.5 rounded-full bg-[var(--surface-sunken)] px-3 py-1 text-sm">
                  {d}
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, daysOff: c.daysOff.filter((x) => x !== d) }))} aria-label={`Remove ${d}`}><Icon name="x" size={13} /></button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <label htmlFor="hp-window" className="text-sm font-medium">How far ahead visitors can book (days)</label>
            <input id="hp-window" type="number" min={1} max={180} value={cfg.windowDays} onChange={(e) => setCfg((c) => ({ ...c, windowDays: Math.max(1, Math.min(180, Number(e.target.value) || 1)) }))} className="mt-2 h-10 w-28 rounded-lg border border-[var(--border-strong)] bg-transparent px-3 text-sm" />
          </div>
        </div>
      </Panel>

      <div><Button type="button" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save homepage settings"}</Button></div>

      <Panel className="p-6">
        <h2 className="text-lg">Consultation requests</h2>
        {!bookings || bookings.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">No requests yet.</p>
        ) : (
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
        )}
      </Panel>
    </div>
  );
}
