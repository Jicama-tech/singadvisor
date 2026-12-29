import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeading, Panel } from "@/components/admin/AdminUI";
import { FieldEditor } from "@/components/admin/pages/FieldEditor";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { BLOCK_DEFS, BUILTIN_LABEL, LAYOUT_FIELDS, newBlock, str, type Block, type BlockType } from "@/lib/blocks";
import { TEMPLATE_PAGES, templateBlocks } from "@/lib/page-templates";
import { PAGE_BANNERS, PART_LABELS } from "@/lib/page-parts";
import { PagePreview } from "@/components/admin/pages/PagePreview";
import { deleteSitePage, getSitePageAdmin, saveSitePage, type PageHeader } from "@/lib/pages-client";

const inputCls = "w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3 py-2 text-sm";
/** A block that stands for the whole page (no named section). */
const isWhole = (b: Block) => b.type === "builtin" && !str(b.props.part);
const partLabel = (slug: string, b: Block) => PART_LABELS[slug]?.[str(b.props.part)] ?? "A section of the page";
const labelOf = (b: Block, slug: string) => (b.type === "builtin" ? (str(b.props.part) ? partLabel(slug, b) : BUILTIN_LABEL) : BLOCK_DEFS[b.type].label);
const firstItem = (b: Block) => { const l = b.props.items; return Array.isArray(l) && l[0] && typeof l[0] === "object" ? str((l[0] as Record<string, unknown>).title) || str((l[0] as Record<string, unknown>).label) || str((l[0] as Record<string, unknown>).value) : ""; };
const summaryOf = (b: Block) => (b.type === "builtin" ? (str(b.props.part) ? "Built into the site: move it, hide it, or put your own blocks around it" : "The page as it is built into the site") : str(b.props.title) || str(b.props.eyebrow) || str(b.props.caption) || str(b.props.name) || firstItem(b) || str(b.props.body).replace(/\s+/g, " ").slice(0, 70) || str(b.props.head) || str(b.props.source) || "");

/** The address a page lives at on the public site. */
const publicPath = (slug: string, custom: boolean) => (custom ? `/p/${slug}` : slug === "home" ? "/" : `/${slug}`);

export default function PageEditor() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [custom, setCustom] = useState(false);
  const [header, setHeader] = useState<PageHeader>({ eyebrow: "", title: "", description: "" });
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [converting, setConverting] = useState(false);

  useEffect(() => {
    let off = false;
    setState("loading");
    getSitePageAdmin(slug)
      .then((p) => {
        if (off) return;
        setTitle(p.title); setCustom(p.custom); setHeader(p.header ?? { eyebrow: "", title: "", description: "" });
        // A page nobody has edited is just its own content: show that as the one block so it can be moved and surrounded.
        setBlocks(p.blocks.length ? p.blocks : p.custom ? [] : [newBlock("builtin")]);
        setState("ready"); setDirty(false);
      })
      .catch(() => { if (!off) setState("missing"); });
    return () => { off = true; };
  }, [slug]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (fn: (b: Block[]) => Block[]) => { setBlocks(fn); setDirty(true); setMsg(null); };
  const move = (i: number, d: number) => edit((b) => { const n = [...b]; const j = i + d; if (j < 0 || j >= n.length) return b; [n[i], n[j]] = [n[j], n[i]]; return n; });

  async function save() {
    setSaving(true); setMsg(null);
    try {
      // A page left as only its own content is stored as "no blocks", so it keeps following the site's own updates.
      const onlyBuiltin = blocks.length === 1 && isWhole(blocks[0]) && blocks[0].visible;
      const saved = await saveSitePage(slug, { ...(custom ? { title } : {}), header, blocks: onlyBuiltin ? [] : blocks });
      setBlocks(saved.blocks.length ? saved.blocks : saved.custom ? [] : [newBlock("builtin")]);
      setDirty(false); setMsg({ ok: true, text: "Saved. The page is updated." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not save." });
    } finally { setSaving(false); }
  }

  async function convert() {
    const label = TEMPLATE_PAGES[slug]?.label ?? slug;
    if (!window.confirm(`Turn the ${label} page into editable blocks? The blocks replace the page's built-in content in this editor. Nothing changes on the site until you press Save, and "Back to the original page" undoes it.`)) return;
    setConverting(true); setMsg(null);
    try {
      const made = await templateBlocks(slug);
      if (!made) throw new Error("This page has no blocks to start from.");
      edit(() => made); setOpen(null);
      setMsg({ ok: true, text: `${made.length} blocks are ready. Look them over, then press Save changes.` });
    } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not make the blocks." }); }
    finally { setConverting(false); }
  }

  async function remove() {
    if (!window.confirm(`Delete the page "${title}"? This cannot be undone.`)) return;
    try { await deleteSitePage(slug); navigate("/admin/pages"); } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not delete." }); }
  }

  if (state === "loading") return <p className="text-sm text-[var(--text-muted)]">Loading…</p>;
  if (state === "missing") return <p className="text-sm">That page was not found. <Link to="/admin/pages" className="text-[var(--accent)] underline">Back to pages</Link></p>;

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,640px)_minmax(0,1fr)] xl:items-start xl:gap-6">
    <div className="min-w-0 max-w-4xl xl:max-w-none">
      <p className="mb-2 text-sm"><Link to="/admin/pages" className="text-[var(--accent)] hover:underline">← All pages</Link></p>
      <PageHeading
        title={custom ? title || "New page" : title}
        description={`Lives at ${publicPath(slug, custom)}. Add blocks, change any text, upload pictures and videos, and put them in the order you want.`}
        action={
          <div className="flex flex-wrap gap-2">
            <a href={publicPath(slug, custom)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 text-sm font-medium hover:border-[var(--accent)]">View page <Icon name="external" size={14} /></a>
            <Button type="button" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>
        }
      />
      {msg && <p role="status" className={`mb-4 rounded-xl px-4 py-2.5 text-sm ${msg.ok ? "bg-emerald-500/10 text-emerald-700" : "bg-red-500/10 text-red-700"}`}>{msg.text}</p>}

      {!custom && TEMPLATE_PAGES[slug] && (() => {
        const asBlocks = !blocks.some(isWhole);
        return (
          <Panel className="mb-5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]/40 p-5">
            <div className="max-w-xl">
              <h2 className="text-base font-semibold">{asBlocks ? "This page is made of editable blocks" : "Turn this page into editable blocks"}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{asBlocks ? "Edit any block below. To go back to how the page was built into the site, use the button." : TEMPLATE_PAGES[slug].note}</p>
            </div>
            {asBlocks
              ? <Button type="button" variant="secondary" onClick={() => { if (window.confirm("Go back to the original page? Your blocks on this page are removed when you press Save.")) { edit(() => [newBlock("builtin")]); setOpen(null); } }}>Back to the original page</Button>
              : <Button type="button" onClick={convert} disabled={converting}>{converting ? "Preparing…" : "Turn into blocks"}</Button>}
          </Panel>
        );
      })()}

      {!custom && (
        <Panel className="mb-5 flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="text-base font-semibold">Change the words and pictures already on this page</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Open the page itself, then click any line to retype it, or any picture to replace it. Nothing is changed until you press Save there.</p>
          </div>
          <a href={`${publicPath(slug, custom)}?edit=1`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-foreground)]">Edit on the page <Icon name="external" size={14} /></a>
        </Panel>
      )}

      {custom && (
        <Panel className="mb-5 p-5">
          <label className="block"><span className="mb-1 block text-sm font-medium">Page name</span>
            <input value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} className={inputCls} /></label>
        </Panel>
      )}

      {!custom && slug !== "home" && (
        <Panel className="mb-5 p-5">
          <h2 className="text-base font-semibold">Top banner wording</h2>
          <p className="mb-3 mt-1 text-xs text-[var(--text-muted)]">Change the small heading, title and intro line at the top of this page. Leave a box empty to keep the original wording.</p>
          <div className="space-y-3">
            {(["eyebrow", "title", "description"] as const).map((k) => (
              <label key={k} className="block"><span className="mb-1 block text-sm font-medium">{{ eyebrow: "Small heading", title: "Title", description: "Intro line" }[k]}</span>
                {k === "description" ? <textarea rows={3} value={header[k]} placeholder={PAGE_BANNERS[slug]?.[k]} onChange={(e) => { setHeader({ ...header, [k]: e.target.value }); setDirty(true); }} className={inputCls} /> : <input value={header[k]} placeholder={PAGE_BANNERS[slug]?.[k]} onChange={(e) => { setHeader({ ...header, [k]: e.target.value }); setDirty(true); }} className={inputCls} />}</label>
            ))}
          </div>
        </Panel>
      )}

      <h2 className="mb-3 text-lg font-semibold">Blocks, top to bottom</h2>
      <ol className="space-y-3">
        {blocks.map((b, i) => {
          const isOpen = open === b.id;
          const def = b.type === "builtin" ? null : BLOCK_DEFS[b.type];
          return (
            <li key={b.id}>
              <Panel className={b.visible ? "" : "opacity-60"}>
                <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                  <button type="button" onClick={() => setOpen(isOpen ? null : b.id)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left" disabled={!def}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)]/10 text-sm font-semibold text-[var(--accent)]">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{labelOf(b, slug)}{!b.visible && " (hidden)"}</span>
                      <span className="block truncate text-xs text-[var(--text-muted)]">{summaryOf(b)}</span>
                    </span>
                  </button>
                  <div className="flex items-center gap-1 text-sm">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded-lg px-2 py-1 hover:bg-[var(--surface-sunken)] disabled:opacity-30">↑</button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} aria-label="Move down" className="rounded-lg px-2 py-1 hover:bg-[var(--surface-sunken)] disabled:opacity-30">↓</button>
                    <button type="button" onClick={() => edit((x) => x.map((y) => (y.id === b.id ? { ...y, visible: !y.visible } : y)))} className="rounded-lg px-2.5 py-1 hover:bg-[var(--surface-sunken)]">{b.visible ? "Hide" : "Show"}</button>
                    {def && <button type="button" onClick={() => setOpen(isOpen ? null : b.id)} className="rounded-lg px-2.5 py-1 font-medium text-[var(--accent)] hover:bg-[var(--surface-sunken)]">{isOpen ? "Close" : "Edit"}</button>}
                    <button type="button" onClick={() => { if (b.type === "builtin" || window.confirm("Remove this block?")) edit((x) => x.filter((y) => y.id !== b.id)); }} aria-label="Remove block" className="rounded-lg px-2 py-1 hover:bg-[var(--surface-sunken)]"><Icon name="trash" size={15} /></button>
                  </div>
                </div>
                {def && isOpen && (
                  <div className="space-y-4 border-t border-[var(--border-subtle)] px-4 py-4">
                    <p className="text-xs text-[var(--text-muted)]">{def.hint}</p>
                    {def.fields.map((f) => (
                      <FieldEditor key={f.key} field={f} value={b.props[f.key]} onChange={(v) => edit((x) => x.map((y) => (y.id === b.id ? { ...y, props: { ...y.props, [f.key]: v } } : y)))} />
                    ))}
                    <details className="rounded-xl border border-[var(--border-subtle)] px-4 py-3">
                      <summary className="cursor-pointer text-sm font-medium">Layout: section name, background and spacing</summary>
                      <div className="mt-3 space-y-3">
                        {LAYOUT_FIELDS.map((f) => (
                          <FieldEditor key={f.key} field={f} value={b.props[f.key]} onChange={(v) => edit((x) => x.map((y) => (y.id === b.id ? { ...y, props: { ...y.props, [f.key]: v } } : y)))} />
                        ))}
                      </div>
                    </details>
                  </div>
                )}
              </Panel>
            </li>
          );
        })}
      </ol>
      {blocks.length === 0 && <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center text-sm text-[var(--text-muted)]">No blocks yet. Add the first one below.</p>}
      {blocks.length > 0 && !blocks.some((b) => b.type === "builtin") && !custom && <p className="mt-3 text-xs text-amber-700">This page's own content has been removed, so visitors see only the blocks above. Add it back with "{BUILTIN_LABEL}" below.</p>}

      <div className="mt-4">
        {!adding ? (
          <Button type="button" variant="secondary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Add a block</Button>
        ) : (
          <Panel className="p-4">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">What do you want to add?</h3><button type="button" className="text-sm text-[var(--text-muted)] hover:underline" onClick={() => setAdding(false)}>Cancel</button></div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(BLOCK_DEFS) as Exclude<BlockType, "builtin">[]).map((t) => (
                <li key={t}>
                  <button type="button" onClick={() => { const nb = newBlock(t); edit((x) => [...x, nb]); setOpen(nb.id); setAdding(false); }} className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-left hover:border-[var(--accent)]">
                    <span className="block font-medium">{BLOCK_DEFS[t].label}</span>
                    <span className="block text-xs text-[var(--text-muted)]">{BLOCK_DEFS[t].hint}</span>
                  </button>
                </li>
              ))}
              {!custom && Object.entries(PART_LABELS[slug] ?? {}).filter(([id]) => !blocks.some((b) => b.type === "builtin" && (str(b.props.part) === id || isWhole(b)))).map(([id, label]) => (
                <li key={id}><button type="button" onClick={() => { edit((x) => [...x, { ...newBlock("builtin"), props: { part: id } }]); setAdding(false); }} className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-left hover:border-[var(--accent)]"><span className="block font-medium">{label}</span><span className="block text-xs text-[var(--text-muted)]">A section that comes with the page. Put it back where you want it.</span></button></li>
              ))}
              {!custom && !blocks.some((b) => b.type === "builtin") && (
                <li><button type="button" onClick={() => { edit((x) => [...x, newBlock("builtin")]); setAdding(false); }} className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-left hover:border-[var(--accent)]"><span className="block font-medium">{BUILTIN_LABEL}</span><span className="block text-xs text-[var(--text-muted)]">Put the page's original content back.</span></button></li>
              )}
            </ul>
          </Panel>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
        <Button type="button" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save changes"}</Button>
        {custom && <button type="button" onClick={remove} className="text-sm text-red-600 hover:underline">Delete this page</button>}
      </div>
    </div>
    <aside className="hidden xl:sticky xl:top-4 xl:block xl:h-[calc(100vh-2rem)]" aria-label="Live preview">
      <PagePreview slug={slug} path={publicPath(slug, custom)} header={header} blocks={blocks} focusId={open} />
    </aside>
    </div>
  );
}
