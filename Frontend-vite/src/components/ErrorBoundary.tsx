import { Component, type ErrorInfo, type ReactNode } from "react";

const RELOAD_KEY = "sa-chunk-reload";

/** A page's script file that cannot be loaded: usually a tab left open across a deploy (the old file names are gone). */
export function isChunkError(err: unknown): boolean {
  const msg = String((err as Error | undefined)?.message ?? err ?? "");
  return /dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|error loading dynamically/i.test(msg);
}

/** Reloads once to pick up the new version; a second failure within a minute is shown instead of looping. */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { /* storage blocked: still reload once */ }
  window.location.reload();
  return true;
}

/**
 * Without this, one failed page load or one render error unmounts the whole app and leaves a blank screen.
 * A stale-deploy load failure reloads by itself; anything else shows a message with a way out.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Page error:", error, info.componentStack);
    if (isChunkError(error)) reloadForNewVersion();
  }
  render() {
    if (!this.state.error) return this.props.children;
    const stale = isChunkError(this.state.error);
    return (
      <div role="alert" className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <h1 className="text-xl font-semibold">{stale ? "A new version is available" : "Something went wrong"}</h1>
        <p className="text-sm opacity-80">{stale ? "This page was opened before an update. Reload to continue." : "This page could not be shown. Reloading usually fixes it. If it keeps happening, tell us what you were doing."}</p>
        <div className="flex gap-3">
          <button className="rounded-full bg-[var(--accent,#10b981)] px-5 py-2 text-sm font-medium text-white" onClick={() => window.location.reload()}>Reload the page</button>
          <button className="rounded-full border px-5 py-2 text-sm font-medium" onClick={() => { window.location.href = "/"; }}>Go to the home page</button>
        </div>
      </div>
    );
  }
}
