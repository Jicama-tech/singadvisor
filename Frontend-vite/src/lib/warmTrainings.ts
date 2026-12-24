/**
 * The Training store is a separate app served under /trainings. Opening it
 * from here is a full page load, and most of the wait is its script and
 * stylesheet downloading from another address. So once this page has settled,
 * quietly fetch the store's page, read which files it uses, and let the
 * browser keep them (prefetch). By the time someone clicks Trainings the files
 * are already in the cache and the store appears almost at once.
 *
 * Nothing here can break the site: every step is best-effort, runs once per
 * visit, and is skipped on data-saver or very slow connections.
 */
const KEY = "sa-trainings-warm";

function link(rel: string, href: string, extra: Record<string, string> = {}) {
  const el = document.createElement("link");
  el.rel = rel;
  el.href = href;
  for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v);
  document.head.appendChild(el);
}

async function warm() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return;
    sessionStorage.setItem(KEY, "1");

    // Read the store page for the files it uses (and open the connection to
    // their host, so the first real request skips DNS and TLS).
    const res = await fetch("/trainings", { credentials: "same-origin" });
    if (!res.ok) return;
    const html = await res.text();
    const origins = new Set<string>();
    const assets = new Set<string>();
    for (const m of html.matchAll(/(?:src|href)="(https?:\/\/[^"]+?\/assets\/[^"]+\.(?:js|css))"/g)) {
      assets.add(m[1]);
      origins.add(new URL(m[1]).origin);
    }
    origins.forEach((o) => link("preconnect", o, { crossorigin: "" }));
    assets.forEach((a) => link("prefetch", a, { as: a.endsWith(".css") ? "style" : "script", crossorigin: "" }));
  } catch {
    /* best effort */
  }
}

export function warmTrainings() {
  if (typeof window === "undefined") return;
  const run = () => void warm();
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  const start = () => (idle ? idle(run, { timeout: 4000 }) : setTimeout(run, 2000));
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
