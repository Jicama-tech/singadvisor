import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { uploadBlockMedia } from "@/lib/pages-client";
import { withBackendUrl } from "@/lib/media-url";

/** Upload a picture or video (or paste an address) for a block field. `value` is the saved path or address. */
export function MediaField({ label, value, onChange, kind, hint }: { label: string; value: string; onChange: (v: string) => void; kind: "image" | "video"; hint?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadBlockMedia(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the file.");
    } finally {
      setBusy(false);
    }
  }

  const src = withBackendUrl(value);
  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] surface-sunken text-[var(--text-muted)]">
          {!value ? <Icon name={kind === "image" ? "image" : "play"} size={20} /> : kind === "image" ? <img src={src} alt="" className="h-full w-full object-cover" /> : <video src={src} className="h-full w-full object-cover" muted preload="metadata" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => input.current?.click()}>
              <Icon name="upload" size={15} />{busy ? "Uploading…" : value ? "Replace" : "Upload"}
            </Button>
            {value && <Button type="button" variant="secondary" size="sm" onClick={() => onChange("")}>Remove</Button>}
          </div>
          <input value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder="or paste an https:// address" className="w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3 py-1.5 text-xs" />
          {hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
          {error && <p role="alert" className="text-xs text-[var(--danger,#dc2626)]">{error}</p>}
        </div>
      </div>
      <input ref={input} type="file" hidden accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/gif" : "video/mp4,video/webm"} onChange={pick} />
    </div>
  );
}
