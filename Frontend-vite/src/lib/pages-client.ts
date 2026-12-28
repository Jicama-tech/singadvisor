import type { Block } from "@/lib/blocks";
import { adminFetch, apiJson } from "@/lib/adminFetch";

export type PageHeader = { eyebrow: string; title: string; description: string };
export type Pair = { from: string; to: string };
export type SitePageData = { slug: string; title: string; custom: boolean; header: PageHeader; blocks: Block[]; texts?: Pair[]; images?: Pair[] };
export type PageSummary = { slug: string; title: string; custom: boolean; blocks: number };

const cache = new Map<string, SitePageData | null>();

/** The visible blocks of one page. Never throws: a page that cannot be read shows as it ships (null), and a custom page that does not exist is null too. */
export async function fetchSitePage(slug: string): Promise<SitePageData | null> {
  if (cache.has(slug)) return cache.get(slug) ?? null;
  try {
    const res = await fetch(`${__API_URL__}/site-pages/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as SitePageData;
    cache.set(slug, data);
    return data;
  } catch {
    return null;
  }
}

export const forgetSitePage = (slug: string) => cache.delete(slug);

export const listSitePages = () => apiJson<PageSummary[]>("/site-pages/admin/list", { admin: true });
export const getSitePageAdmin = (slug: string) => apiJson<SitePageData>(`/site-pages/admin/${encodeURIComponent(slug)}`, { admin: true });
export const saveSitePage = (slug: string, body: { title?: string; header?: PageHeader; blocks?: Block[]; texts?: Pair[]; images?: Pair[] }) => {
  forgetSitePage(slug);
  return apiJson<SitePageData>(`/site-pages/admin/${encodeURIComponent(slug)}`, { admin: true, method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
};
export const createSitePage = (slug: string, title: string) =>
  apiJson<SitePageData>("/site-pages/admin", { admin: true, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, title }) });
export async function deleteSitePage(slug: string) {
  forgetSitePage(slug);
  await apiJson(`/site-pages/admin/${encodeURIComponent(slug)}`, { admin: true, method: "DELETE" });
}

/** Uploads a picture or short video for a block (the same store the landing page uses) and returns its path. */
export async function uploadBlockMedia(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await adminFetch(`${__API_URL__}/uploads/landing`, { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string | string[] };
  if (!res.ok || !data.url) throw new Error((Array.isArray(data.message) ? data.message.join(" ") : data.message) || "Could not upload the file.");
  return data.url;
}
