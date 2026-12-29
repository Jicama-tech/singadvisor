import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import MarketingShell from "@/components/site/MarketingShell";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { EmptyState, PageHero } from "@/components/ui/Section";
import { fetchSitePage, type SitePageData } from "@/lib/pages-client";
import { usePreviewDraft } from "@/lib/page-preview";

/** A page the admin made (served at /p/<address>): just a title and its blocks. */
export default function CustomPage() {
  const { slug = "" } = useParams();
  const [saved, setPage] = useState<SitePageData | null | undefined>(undefined);
  const draft = usePreviewDraft(slug);
  const page = draft && saved ? { ...saved, header: draft.header, blocks: draft.blocks } : saved;

  useEffect(() => {
    setPage(undefined);
    let off = false;
    void fetchSitePage(slug).then((p) => { if (!off) setPage(p); });
    return () => { off = true; };
  }, [slug]);

  useEffect(() => {
    if (page?.title) document.title = `${page.title} | SingAdvisor`;
  }, [page]);

  return (
    <MarketingShell>
      {page === undefined ? <div className="min-h-[60vh]" aria-busy="true" /> : !page || !page.custom ? (
        <div className="container-page py-24"><EmptyState title="Page not found" description="This page does not exist, or has been removed." /></div>
      ) : page.blocks.length === 0 ? (
        <PageHero eyebrow={page.header.eyebrow} title={page.header.title || page.title} description={page.header.description} />
      ) : (
        <BlockRenderer blocks={page.blocks} />
      )}
    </MarketingShell>
  );
}
