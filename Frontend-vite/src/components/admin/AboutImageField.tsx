import { useEffect, useRef, useState } from "react";
import { ImageCropModal } from "@/components/admin/ImageCropModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { uploadContentImage } from "@/adminActions";
import { withBackendUrl } from "@/lib/media-url";

/** Browse, crop, upload: a controlled photo slot for the About page. `value` is the saved path (a shipped /Images path or an upload). */
export function AboutImageField({
  label, value, onChange, aspect, hint,
}: {
  label: string; value: string; onChange: (path: string) => void; aspect: number; hint?: string;
}) {
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (cropSrc) URL.revokeObjectURL(cropSrc); }, [cropSrc]);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setCropSrc(URL.createObjectURL(file));
  }

  async function cropped(file: File) {
    setCropSrc(null);
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadContentImage(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">{label}</span>
      <div className="flex flex-wrap items-start gap-4">
        <div
          className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-sunken"
          style={{ width: 176, aspectRatio: String(aspect) }}
        >
          {value ? <img src={withBackendUrl(value)} alt="" className="h-full w-full object-cover" /> : (
            <span className="grid h-full w-full place-items-center text-[var(--text-muted)]"><Icon name="image" size={20} /></span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={uploading} onClick={() => input.current?.click()}>
            <Icon name="upload" size={15} />
            {uploading ? "Uploading…" : "Replace photo"}
          </Button>
          <p className="max-w-[16rem] text-xs text-[var(--text-muted)]">
            {hint ?? "JPEG, PNG, WebP or GIF. You crop it before it uploads. Save the page to publish it."}
          </p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} className="hidden" />
      {cropSrc && (
        <ImageCropModal open image={cropSrc} defaultAspect={aspect} outputType="image/webp" onClose={() => setCropSrc(null)} onCropComplete={cropped} />
      )}
    </div>
  );
}
