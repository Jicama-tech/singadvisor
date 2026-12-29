import { useEffect, useState } from "react";
import type { Block } from "@/lib/blocks";
import type { PageHeader } from "@/lib/pages-client";

export type PreviewDraft = { header: PageHeader; blocks: Block[] };

/** True when this page is shown inside the admin's preview pane (it is framed by the same site and asked for ?preview=1). */
export const inPreviewFrame = () => typeof window !== "undefined" && window.parent !== window && new URLSearchParams(window.location.search).has("preview");

/**
 * The admin's unsaved changes, sent from the page editor next to this page. Only the same site can send them, and they are used
 * only to draw the page here: nothing is saved and nothing leaves the browser. Null when this is not a preview or nothing has arrived.
 */
export function usePreviewDraft(slug: string): PreviewDraft | null {
  const [draft, setDraft] = useState<PreviewDraft | null>(null);
  useEffect(() => {
    if (!inPreviewFrame()) return;
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const d = e.data as { type?: string; slug?: string; header?: PageHeader; blocks?: Block[]; id?: string } | null;
      if (d?.slug !== slug) return; // the frame may have moved on to another page: the draft is for one page only
      if (d?.type === "sa-preview" && Array.isArray(d.blocks) && d.header) setDraft({ header: d.header, blocks: d.blocks });
      if (d?.type === "sa-scroll" && d.id) {
        const el = document.querySelector(`[data-block="${CSS.escape(d.id)}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("message", on);
    window.parent.postMessage({ type: "sa-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", on);
  }, [slug]);
  return draft;
}
