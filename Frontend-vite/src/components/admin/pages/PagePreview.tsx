import { useCallback, useEffect, useRef, useState } from "react";
import type { Block } from "@/lib/blocks";
import type { PageHeader } from "@/lib/pages-client";

/**
 * The public page, drawn live beside the editor. It is the real page in a frame, sent the unsaved blocks as they are typed, so what shows
 * here is what visitors will see after Save. `focusId` scrolls the preview to the block being edited.
 */
export function PagePreview({ slug, path, header, blocks, focusId }: { slug: string; path: string; header: PageHeader; blocks: Block[]; focusId: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [size, setSize] = useState({ w: 600, h: 700 });

  const post = useCallback((msg: unknown) => frame.current?.contentWindow?.postMessage(msg, window.location.origin), []);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && (e.data as { type?: string })?.type === "sa-preview-ready") setReady(true);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  // the draft goes across a moment after the last keystroke
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => post({ type: "sa-preview", slug, header, blocks }), 150);
    return () => window.clearTimeout(t);
  }, [ready, slug, header, blocks, post]);

  useEffect(() => { if (ready && focusId) post({ type: "sa-scroll", slug, id: focusId }); }, [ready, slug, focusId, post]);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const frameW = device === "desktop" ? 1100 : 390;
  const scale = Math.min(1, size.w / frameW);
  const shownW = frameW * scale;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-sunken)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-sm">
        <span className="font-medium">Live preview <span className="font-normal text-[var(--text-muted)]">{ready ? "· updates as you type" : "· loading…"}</span></span>
        <span className="inline-flex rounded-full surface-sunken p-0.5">
          {(["desktop", "phone"] as const).map((d) => (
            <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d} className={`rounded-full px-3 py-1 text-xs font-medium ${device === d ? "bg-[var(--surface)] shadow-sm" : "text-[var(--text-muted)]"}`}>{d === "desktop" ? "Computer" : "Phone"}</button>
          ))}
        </span>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        <iframe
          ref={frame}
          title="Live preview of the page"
          src={`${path}${path.includes("?") ? "&" : "?"}preview=1`}
          style={{ width: frameW, height: size.h / scale, transform: `scale(${scale})`, transformOrigin: "top left", marginLeft: Math.max(0, (size.w - shownW) / 2), border: 0, background: "var(--surface)" }}
        />
      </div>
    </div>
  );
}
