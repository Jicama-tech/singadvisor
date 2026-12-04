import { useState } from "react";
import { uploadContentImage } from "@/adminActions";
import { Icon } from "@/components/ui/Icon";
import { withBackendUrl } from "@/lib/media-url";

type Slide = { src: string; caption: string };
const MAX = 12;

/** Photo list for the hero slideshow. Each file uploads as soon as it is
 * chosen (same as the other image pickers in this admin); the list itself is
 * saved with the rest of the hero form, via the hidden field beside it. */
export function HeroSlidesEditor({ value, onChange }: { value: Slide[]; onChange: (slides: Slide[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    try {
      const added: Slide[] = [];
      for (const f of Array.from(files).slice(0, MAX - value.length)) {
        const { url } = await uploadContentImage(f);
        added.push({ src: url, caption: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") });
      }
      onChange([...value, ...added]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload the image.");
    } finally {
      setBusy(false);
    }
  }

  const move = (i: number, d: -1 | 1) => {
    const a = [...value];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    onChange(a);
  };

  return (
    <div className="flex flex-col gap-3">
      {value.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((s, i) => (
            <li key={s.src} className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <img src={withBackendUrl(s.src)} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="flex items-center gap-1.5 p-2">
                <input
                  value={s.caption}
                  maxLength={160}
                  onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
                  aria-label="Caption"
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-transparent px-2 text-sm"
                />
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move earlier" className="px-1 disabled:opacity-30"><Icon name="chevron-left" size={16} /></button>
                <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move later" className="px-1 disabled:opacity-30"><Icon name="chevron-right" size={16} /></button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove photo" className="px-1 text-[var(--text-muted)] hover:text-[var(--danger,#d6453d)]"><Icon name="trash" size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 py-2 text-sm hover:border-[var(--accent)]">
        <Icon name="upload" size={16} /> {busy ? "Uploading…" : "Add photos"}
        <input type="file" accept="image/*" multiple hidden disabled={busy || value.length >= MAX} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      </label>
      <p className="text-xs text-[var(--text-muted)]">Up to {MAX} photos. Press “Save changes” below to publish them.</p>
      {error && <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
