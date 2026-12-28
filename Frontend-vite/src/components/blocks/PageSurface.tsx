import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { saveSitePage, uploadBlockMedia, forgetSitePage, type Pair } from "@/lib/pages-client";
import { withBackendUrl } from "@/lib/media-url";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "NOSCRIPT", "SVG"]);
type Rec = { key: string; applied: string };

/** Lays the admin's saved wording and pictures over a page's DOM: a line whose original wording matches shows the new one. */
function apply(root: HTMLElement, texts: Map<string, string>, imgs: Map<string, string>, recs: WeakMap<Text, Rec>) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const parent = n.parentElement;
    if (!parent || SKIP.has(parent.tagName.toUpperCase()) || parent.closest("[data-editing],[data-edit-ui]")) continue;
    let rec = recs.get(n);
    if (rec && n.data !== rec.applied) { recs.delete(n); rec = undefined; } // the page changed this text itself: it is new text now
    const key = rec ? rec.key : norm(n.data);
    if (!key) continue;
    const to = texts.get(key);
    if (to !== undefined) {
      const lead = /^\s/.test(n.data) ? " " : "", trail = /\s$/.test(n.data) ? " " : "";
      const want = lead + to + trail;
      if (n.data !== want) { n.data = want; }
      recs.set(n, { key, applied: want });
    } else if (rec) {
      n.data = rec.key;
      recs.delete(n);
    }
  }
  root.querySelectorAll("img").forEach((img) => {
    const was = img.dataset.origSrc;
    if (was && img.getAttribute("src") !== img.dataset.appliedSrc) { delete img.dataset.origSrc; delete img.dataset.appliedSrc; }
    const key = img.dataset.origSrc ?? img.getAttribute("src") ?? "";
    const to = imgs.get(key);
    if (to) {
      const src = withBackendUrl(to);
      if (img.getAttribute("src") !== src) {
        img.dataset.origSrc = key; img.dataset.appliedSrc = src; img.removeAttribute("srcset"); img.setAttribute("src", src);
      }
    } else if (img.dataset.origSrc) {
      img.setAttribute("src", img.dataset.origSrc); delete img.dataset.origSrc; delete img.dataset.appliedSrc;
    }
  });
}

function textAt(x: number, y: number): Text | null {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null };
  const node = d.caretRangeFromPoint ? d.caretRangeFromPoint(x, y)?.startContainer : d.caretPositionFromPoint?.(x, y)?.offsetNode;
  return node && node.nodeType === Node.TEXT_NODE ? (node as Text) : null;
}

const EDIT_CSS = `
[data-edit-on] :is(h1,h2,h3,h4,h5,p,li,span,a,button,dt,dd,label,summary,figcaption,td,th,strong,em):hover{outline:1px dashed #12a38a;outline-offset:2px;cursor:text}
[data-edit-on] img:hover{outline:3px dashed #12a38a;outline-offset:-3px;cursor:pointer}
[data-editing]{outline:2px solid #12a38a;outline-offset:2px;background:rgba(18,163,138,.12);cursor:text}`;

/**
 * Wraps a page's output. Always applies the admin's saved wording and pictures. When an admin opens the page with
 * ?edit=1, every line and picture becomes click-to-edit, with a bar to save the changes.
 */
export function PageSurface({ slug, texts: savedTexts, images: savedImages, children }: { slug: string; texts: Pair[]; images: Pair[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const recs = useRef(new WeakMap<Text, Rec>());
  const texts = useRef(new Map(savedTexts.map((p) => [p.from, p.to])));
  const imgs = useRef(new Map(savedImages.map((p) => [p.from, p.to])));
  const editing = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("edit") === "1" && !!sessionStorage.getItem("token");
  const [changes, setChanges] = useState(0);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const imgTarget = useRef<HTMLImageElement | null>(null);

  const run = () => { if (root.current) apply(root.current, texts.current, imgs.current, recs.current); };

  useLayoutEffect(() => {
    run();
    if (!root.current) return;
    let frame = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(run); });
    mo.observe(root.current, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src"] });
    return () => { mo.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (!editing || !root.current) return;
    const el = root.current;
    el.setAttribute("data-edit-on", "");
    const style = document.createElement("style");
    style.textContent = EDIT_CSS;
    document.head.appendChild(style);

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("[data-edit-ui],[data-editing]")) return;
      e.preventDefault(); e.stopPropagation();
      if (t.tagName === "IMG") { imgTarget.current = t as HTMLImageElement; file.current?.click(); return; }
      const node = textAt(e.clientX, e.clientY);
      const p = node?.parentElement;
      if (!node || !p || SKIP.has(p.tagName.toUpperCase()) || !norm(node.data) || !el.contains(node)) return;
      const rec = recs.current.get(node);
      const key = rec && node.data === rec.applied ? rec.key : norm(node.data);
      const lead = /^\s/.test(node.data) ? " " : "", trail = /\s$/.test(node.data) ? " " : "";
      const span = document.createElement("span");
      span.setAttribute("data-editing", "");
      span.contentEditable = "plaintext-only";
      if (span.contentEditable !== "plaintext-only") span.contentEditable = "true";
      span.textContent = norm(node.data);
      const before = node.data;
      node.data = "";
      node.after(span);
      span.focus();
      const sel = window.getSelection();
      sel?.selectAllChildren(span);
      sel?.collapseToEnd();
      let done = false;
      const finish = (keep: boolean) => {
        if (done) return; done = true;
        const next = norm(span.textContent ?? "");
        span.remove();
        if (!keep || !next) { node.data = before; return; }
        if (next === key) texts.current.delete(key); else texts.current.set(key, next);
        node.data = lead + next + trail;
        recs.current.set(node, { key, applied: node.data });
        setChanges((c) => c + 1); setStatus(null);
      };
      span.addEventListener("blur", () => finish(true));
      span.addEventListener("keydown", (k) => {
        if (k.key === "Enter") { k.preventDefault(); span.blur(); }
        if (k.key === "Escape") { k.preventDefault(); finish(false); }
      });
    };
    el.addEventListener("click", onClick, true);
    return () => { el.removeEventListener("click", onClick, true); el.removeAttribute("data-edit-on"); style.remove(); };
  }, [editing]);

  async function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    const img = imgTarget.current;
    if (!f || !img) return;
    try {
      const url = await uploadBlockMedia(f);
      const key = img.dataset.origSrc ?? img.getAttribute("src") ?? "";
      imgs.current.set(key, url); run(); setChanges((c) => c + 1); setStatus(null);
    } catch (err) { setStatus({ ok: false, text: err instanceof Error ? err.message : "Could not upload the picture." }); }
  }

  async function save() {
    setSaving(true); setStatus(null);
    try {
      await saveSitePage(slug, {
        texts: [...texts.current].map(([from, to]) => ({ from, to })),
        images: [...imgs.current].map(([from, to]) => ({ from, to })),
      });
      forgetSitePage(slug); setChanges(0); setStatus({ ok: true, text: "Saved. Visitors now see these changes." });
    } catch (err) { setStatus({ ok: false, text: err instanceof Error ? err.message : "Could not save." }); }
    finally { setSaving(false); }
  }

  function reset() {
    if (!window.confirm("Put every line and picture on this page back to the original? (Save to keep this.)")) return;
    texts.current.clear(); imgs.current.clear(); run(); setChanges((c) => c + 1);
  }

  return (
    <div ref={root}>
      {children}
      {editing && (
        <div data-edit-ui className="fixed inset-x-0 bottom-4 z-[100] mx-auto flex w-fit max-w-[95vw] flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-raised)] px-4 py-3 text-sm shadow-xl">
          <span className="font-medium">Editing this page: click any words or picture to change it.</span>
          <span className="text-[var(--text-muted)]">{changes ? `${changes} unsaved` : "no unsaved changes"}</span>
          {status && <span role="status" className={status.ok ? "text-emerald-600" : "text-red-600"}>{status.text}</span>}
          <button type="button" onClick={save} disabled={saving || changes === 0} className="rounded-full bg-[var(--accent)] px-4 py-1.5 font-medium text-[var(--accent-foreground)] disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
          <button type="button" onClick={reset} className="rounded-full border border-[var(--border-strong)] px-3 py-1.5">Reset page</button>
          <a href={window.location.pathname} className="rounded-full border border-[var(--border-strong)] px-3 py-1.5">Done</a>
          <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickImage} />
        </div>
      )}
    </div>
  );
}
