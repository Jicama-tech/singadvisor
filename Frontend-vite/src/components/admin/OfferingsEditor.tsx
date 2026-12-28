import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminFetch";
import { Button } from "@/components/ui/Button";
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

/**
 * Editor for the homepage's "Everything in one place" rows. Lives on the Landing page, where the section itself is
 * shown, hidden and moved. Saves only the rows; the rest of the homepage settings are left alone.
 */
export function OfferingsEditor() {
  const [rows, setRows] = useState<Row[]>(() => rowsFrom(undefined));
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const c = (await fetch(`${__API_URL__}/homepage/config`).then((r) => r.json())) as { offerings?: OfferingEdit[] };
        setRows(rowsFrom(c.offerings));
      } catch {
        setMsg({ ok: false, text: "Could not load the saved rows." });
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await adminFetch(`${__API_URL__}/homepage/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerings: editsFrom(rows) }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        throw new Error((Array.isArray(body?.message) ? body?.message[0] : body?.message) || "Could not save.");
      }
      const saved = (await res.json()) as { offerings?: OfferingEdit[] };
      setRows(rowsFrom(saved.offerings));
      setMsg({ ok: true, text: "Saved. The homepage shows it now." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save." });
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return <Panel className="p-6"><p className="text-sm text-[var(--text-muted)]">Loading…</p></Panel>;

  return (
    <div className="flex flex-col gap-6">
      <Panel className="p-6">
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
          The rows of pictures and descriptions on the homepage. The first has its picture on the right, the next on the left, and so on. Use Show or Hide and the arrows on the Landing page list to turn the whole section on or off and move it up or down. Change any words or picture and save. Clear a box to put the original wording back. Switch a row off to hide it.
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


      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save rows"}</Button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-[var(--accent)]" : "text-red-600 dark:text-red-400"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}
