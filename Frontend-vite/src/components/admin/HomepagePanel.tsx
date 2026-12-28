import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminFetch";
import { DEFAULT_HOME_CONFIG, type HomeConfig } from "@/lib/homeConfig";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/admin/AdminUI";
import { Link } from "react-router-dom";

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
          chatEnabled: cfg.chatEnabled,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        throw new Error((Array.isArray(body?.message) ? body?.message[0] : body?.message) || "Could not save.");
      }
      const saved = { ...DEFAULT_HOME_CONFIG, ...((await res.json()) as HomeConfig) };
      setCfg(saved);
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
          The picture-and-description rows on the homepage are now a Landing page section: show, hide, move and edit them under <Link to="/admin/landing/offerings" className="font-medium text-[var(--accent)] hover:underline">Landing page, Everything in one place</Link>.
        </p>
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
