import { MediaField } from "@/components/admin/pages/MediaField";
import { Icon } from "@/components/ui/Icon";
import type { Field } from "@/lib/blocks";

type Props = Record<string, unknown>;
const inputCls = "w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3 py-2 text-sm";

function blank(fields: Field[]): Props {
  return Object.fromEntries(fields.map((f) => [f.key, f.kind === "list" ? [] : ""]));
}

/** One field of a block, drawn by its kind. Lists draw their own items with the same component. */
export function FieldEditor({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  const hint = field.hint && <span className="mt-1 block text-xs text-[var(--text-muted)]">{field.hint}</span>;

  if (field.kind === "image" || field.kind === "video") {
    return <MediaField label={field.label} value={text} onChange={onChange} kind={field.kind} hint={field.hint} />;
  }
  if (field.kind === "list") {
    const items = Array.isArray(value) ? (value as Props[]) : [];
    const fields = field.itemFields ?? [];
    const set = (next: Props[]) => onChange(next);
    const move = (i: number, d: number) => { const n = [...items]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(n); };
    return (
      <div>
        <span className="mb-1 block text-sm font-medium">{field.label}</span>
        <ul className="space-y-3">
          {items.map((it, i) => (
            <li key={i} className="rounded-xl border border-[var(--border-subtle)] p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                <span>{field.itemLabel ?? "item"} {i + 1}</span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded px-1.5 py-1 hover:bg-[var(--surface-sunken)] disabled:opacity-30">&uarr;</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down" className="rounded px-1.5 py-1 hover:bg-[var(--surface-sunken)] disabled:opacity-30">&darr;</button>
                  <button type="button" onClick={() => set(items.filter((_, j) => j !== i))} aria-label={`Remove ${field.itemLabel ?? "item"}`} className="rounded p-1 hover:bg-[var(--surface-sunken)]"><Icon name="trash" size={15} /></button>
                </span>
              </div>
              <div className="space-y-3">
                {fields.map((f) => <FieldEditor key={f.key} field={f} value={it[f.key]} onChange={(v) => set(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />)}
              </div>
            </li>
          ))}
        </ul>
        {items.length < (field.max ?? 12) && (
          <button type="button" onClick={() => set([...items, blank(fields)])} className="mt-2 rounded-full border border-dashed border-[var(--border-strong)] px-4 py-1.5 text-sm font-medium text-[var(--accent)] hover:border-[var(--accent)]">
            + Add {field.itemLabel ?? "item"}
          </button>
        )}
      </div>
    );
  }
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{field.label}</span>
      {field.kind === "long" ? (
        <textarea rows={5} value={text} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      ) : field.kind === "select" ? (
        <select value={text} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {(field.options ?? []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      ) : field.kind === "number" ? (
        <input type="number" min={field.min} max={field.max} value={text} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} className={inputCls} />
      ) : (
        <input value={text} onChange={(e) => onChange(e.target.value)} className={inputCls} placeholder={field.kind === "link" ? "/events or https://…" : undefined} />
      )}
      {hint}
    </label>
  );
}
