import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from "react";
import type { PagePart } from "@/lib/page-parts";
import { PageSurface } from "@/components/blocks/PageSurface";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { usePreviewDraft } from "@/lib/page-preview";
import { fetchSitePage, type PageHeader, type SitePageData } from "@/lib/pages-client";

const HeaderContext = createContext<PageHeader | null>(null);

/** The admin's words for a page's top banner (blank fields mean "keep the original wording"). Read by PageHero. */
export const usePageHeaderOverride = () => useContext(HeaderContext);

/**
 * Wraps a public page so the admin can change it: the page's own content is the "builtin" block, and any others
 * the admin has added come before, after or instead of it. A page nobody has edited renders exactly as it ships.
 */
export function EditablePage({ slug, head, parts, children }: { slug: string; /** the page's title and description for search engines: always shown */ head?: ReactNode; /** the page's own content as named sections (or pass it as children) */ parts?: PagePart[]; children?: ReactNode }) {
  const [saved, setPage] = useState<SitePageData | null | undefined>(undefined);
  // inside the admin's preview pane the unsaved draft is shown instead of what is saved
  const draft = usePreviewDraft(slug);
  const page = draft ? { ...(saved ?? { slug, title: slug, custom: false }), header: draft.header, blocks: draft.blocks } as SitePageData : saved;

  useEffect(() => {
    let off = false;
    const timer = window.setTimeout(() => { if (!off) setPage((p) => (p === undefined ? null : p)); }, 3000);
    void fetchSitePage(slug).then((p) => { if (!off) setPage(p); });
    return () => { off = true; window.clearTimeout(timer); };
  }, [slug]);

  if (page === undefined) return <div className="min-h-[60vh]" aria-busy="true" />;
  const surface = (inner: ReactNode) => (
    <PageSurface slug={slug} texts={page?.texts ?? []} images={page?.images ?? []}>{inner}</PageSurface>
  );
  const whole = parts ? parts.map((p) => <Fragment key={p.id}>{p.node}</Fragment>) : children;
  if (!page || page.blocks.length === 0) {
    return <HeaderContext.Provider value={page?.header ?? null}>{surface(<>{head}{whole}</>)}</HeaderContext.Provider>;
  }
  return (
    <HeaderContext.Provider value={page.header}>
      {surface(<>{head}<BlockRenderer blocks={page.blocks} builtin={whole} parts={parts} /></>)}
    </HeaderContext.Provider>
  );
}
