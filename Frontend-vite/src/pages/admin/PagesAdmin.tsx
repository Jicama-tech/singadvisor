import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeading, Panel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/Button";
import { createSitePage, listSitePages, type PageSummary } from "@/lib/pages-client";

const inputCls = "w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3 py-2 text-sm";
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

/** Every page of the site that can be edited with blocks, and a form to make a new one. */
export default function PagesAdmin() {
  const navigate = useNavigate();
  const [pages, setPages] = useState<PageSummary[] | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void listSitePages().then(setPages).catch(() => setPages([])); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const p = await createSitePage(slug, title); navigate(`/admin/pages/${p.slug}`); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create the page."); }
    finally { setBusy(false); }
  }

  return (
    <div className="max-w-4xl">
      <PageHeading title="Pages" description="Every page of the site can be changed here: its wording, pictures, videos, and extra sections such as carousels. Pages you have not edited stay exactly as they are." />
      <Panel>
        <ul className="divide-y divide-[var(--border-subtle)]">
          {(pages ?? []).map((p) => (
            <li key={p.slug}>
              <Link to={`/admin/pages/${p.slug}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[var(--surface-sunken)]">
                <span>
                  <span className="block font-medium">{p.title}{p.custom && <span className="ml-2 rounded-full bg-[var(--accent)]/10 px-2 py-0.5 text-xs text-[var(--accent)]">Your page</span>}</span>
                  <span className="block text-xs text-[var(--text-muted)]">{p.custom ? `/p/${p.slug}` : p.slug === "home" ? "/" : `/${p.slug}`} · {p.blocks ? `${p.blocks} blocks` : "as built into the site"}</span>
                </span>
                <span className="text-sm font-medium text-[var(--accent)]">Edit →</span>
              </Link>
            </li>
          ))}
          {pages === null && <li className="px-5 py-4 text-sm text-[var(--text-muted)]">Loading…</li>}
        </ul>
      </Panel>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Make a new page</h2>
      <Panel className="p-5">
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block"><span className="mb-1 block text-sm font-medium">Page name</span>
            <input value={title} onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} className={inputCls} placeholder="Our promise" required /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Address</span>
            <input value={slug} onChange={(e) => { setTouched(true); setSlug(slugify(e.target.value)); }} className={inputCls} placeholder="our-promise" required />
            <span className="mt-1 block text-xs text-[var(--text-muted)]">singadvisor.com/p/{slug || "…"}</span></label>
          <Button type="submit" disabled={busy || !title.trim() || slug.length < 2}>{busy ? "Creating…" : "Create page"}</Button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <p className="mt-3 text-xs text-[var(--text-muted)]">A new page is not in the menu. Link to it from a button or card on any page, using its address.</p>
      </Panel>
    </div>
  );
}
