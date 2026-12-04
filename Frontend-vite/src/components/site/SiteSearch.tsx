import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { fetchJobs, fetchPosts, fetchServices, fetchTrainings } from "@/lib/contentClient";
import { fetchPublishedEvents } from "@/lib/events-client";

type Entry = { kind: string; title: string; text: string; href: string };

/** Pages that are not records but that people search for by name. */
const PAGES: Entry[] = [
  { kind: "Page", title: "Membership", text: "plans perks members", href: "/membership" },
  { kind: "Page", title: "Newsletter", text: "issues subscribe", href: "/newsletter" },
  { kind: "Page", title: "About us", text: "who we are team", href: "/about" },
  { kind: "Page", title: "Contact", text: "call back email whatsapp address office", href: "/contact" },
  { kind: "Page", title: "Book a consultation", text: "calendar venkat appointment", href: "/#calendar" },
];

function score(e: Entry, terms: string[]): number {
  const title = e.title.toLowerCase();
  const text = e.text.toLowerCase();
  let s = 0;
  for (const t of terms) {
    if (title.includes(t)) s += title.startsWith(t) ? 4 : 3;
    else if (text.includes(t)) s += 1;
    else return 0; // every word must match somewhere
  }
  return s;
}

/** Search across programmes, events, articles, services and roles. The index
 * is built from the same public endpoints the pages use, fetched once on first
 * open — nothing is searched server-side. */
export function SiteSearch({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Entry[] | null>(null);
  const [active, setActive] = useState(0);
  const loading = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || index || loading.current) return;
    loading.current = true;
    void (async () => {
      const [trainings, events, posts, services, jobs] = await Promise.all([
        fetchTrainings(),
        fetchPublishedEvents({ includePast: true }),
        fetchPosts(),
        fetchServices(),
        fetchJobs(),
      ]);
      setIndex([
        ...PAGES,
        ...trainings.map((t) => ({ kind: "Programme", title: t.title, text: `${t.summary} ${t.category}`, href: `/trainings/${t.slug}` })),
        ...events.map((e) => ({ kind: "Event", title: e.title, text: `${e.summary} ${e.venue}`, href: `/events/${e.slug}` })),
        ...posts.map((p) => ({ kind: "Article", title: p.title, text: `${p.excerpt} ${p.category}`, href: `/blog/${p.slug}` })),
        ...services.map((s) => ({ kind: "Consultancy", title: s.title, text: s.summary, href: `/consultancy/${s.slug}` })),
        ...jobs.map((j) => ({ kind: "Career", title: j.title, text: `${j.summary} ${j.department}`, href: `/careers/${j.slug}` })),
      ]);
    })();
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!index || terms.length === 0) return [];
    return index
      .map((e) => ({ e, s: score(e, terms) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map((r) => r.e);
  }, [index, query]);

  function go(entry: Entry) {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    if (entry.href.startsWith("/#")) {
      navigate("/");
      window.setTimeout(() => document.getElementById(entry.href.slice(2))?.scrollIntoView({ behavior: "smooth" }), 150);
    } else navigate(entry.href);
  }

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) go(results[active]);
  };
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setActive(0);
    setOpen(true);
  };

  return (
    <div ref={box} className="relative">
      {/* Wide screens: an always-visible search bar. Narrower: the icon below. */}
      <div className="relative hidden xl:block">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          value={query}
          onChange={onChange}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Search…"
          aria-label="Search the site"
          className="h-10 w-48 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-sunken)] pl-9 pr-3 text-sm outline-none transition-all focus:w-64 focus:border-[var(--accent)]"
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          window.setTimeout(() => input.current?.focus(), 0);
        }}
        aria-label="Search the site"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full xl:hidden text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-sunken)] hover:text-[var(--text-primary)]"
      >
        <Icon name="search" size={18} />
      </button>

      {open && (
        <div className="fixed inset-x-4 top-[4.5rem] z-50 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 shadow-[var(--shadow-lift)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[26rem] xl:top-11">
          <input
            ref={input}
            value={query}
            onChange={onChange}
            onKeyDown={onKey}
            placeholder="Search programmes, events, articles…"
            aria-label="Search"
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-transparent px-3.5 text-sm outline-none focus:border-[var(--accent)] xl:hidden"
          />
          <div className="mt-2 max-h-80 overflow-y-auto" role="listbox" aria-label="Search results">
            {query.trim() === "" ? (
              <p className="px-2 py-3 text-sm text-[var(--text-muted)]">Type to search trainings, events, articles and more.</p>
            ) : !index ? (
              <p className="px-2 py-3 text-sm text-[var(--text-muted)]">Loading…</p>
            ) : results.length === 0 ? (
              <p className="px-2 py-3 text-sm text-[var(--text-muted)]">No matches for “{query}”.</p>
            ) : (
              results.map((r, i) => (
                <button key={r.href + r.title} type="button" role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(r)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm ${i === active ? "bg-[var(--surface-sunken)]" : ""}`}>
                  <span className="truncate text-[var(--text-primary)]">{r.title}</span>
                  <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[0.7rem] font-medium text-[var(--accent-on-soft)]">{r.kind}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
