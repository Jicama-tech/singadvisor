import { useEffect, useRef, useState } from "react";
import { fetchJobs, fetchNewsletters, fetchPosts, fetchServices, fetchTrainings } from "@/lib/contentClient";
import { fetchPublishedEvents, toEventCardData } from "@/lib/events-client";
import { CAROUSEL_SOURCES } from "@/lib/blocks";
import { withBackendUrl } from "@/lib/media-url";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Icon } from "@/components/ui/Icon";
import { SmartLink } from "@/components/blocks/SmartLink";

type Item = { key: string; title: string; text: string; image: string; href: string; meta?: string };

const clip = (s: string, n = 120) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(+d) ? "" : d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
};

/** The OBIES store (programmes and courses) is served under /trainings on the same address. */
async function store<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`/trainings/api/store/singadvisor${path}`);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** The cards for one source, newest or featured first. A source that cannot be reached gives an empty list (the block then hides itself). */
async function load(source: string, count: number): Promise<Item[]> {
  switch (source) {
    case "events": {
      // Upcoming events first; when there are fewer than asked for (or none), the most recent past ones fill the row.
      const upcoming = await fetchPublishedEvents();
      let rows = upcoming.slice(0, count).map((e) => ({ e, past: false }));
      if (rows.length < count) {
        const seen = new Set(upcoming.map((e) => e.slug));
        const past = (await fetchPublishedEvents({ includePast: true }))
          .filter((e) => !seen.has(e.slug))
          .sort((a, b) => +new Date(b.startDate) - +new Date(a.startDate))
          .slice(0, count - rows.length);
        rows = [...rows, ...past.map((e) => ({ e, past: true }))];
      }
      return rows.map(({ e, past }) => {
        const c = toEventCardData(e);
        return { key: c.slug, title: c.title, text: clip(c.summary), image: c.image, href: `/events/${c.slug}`, meta: `${past ? "Past event · " : ""}${day(c.startDate)}` };
      });
    }
    case "blog": {
      const rows = await fetchPosts();
      return rows.slice(0, count).map((p) => ({ key: p.slug, title: p.title, text: clip(p.excerpt), image: withBackendUrl(p.coverImage), href: `/blog/${p.slug}`, meta: p.category }));
    }
    case "newsletter": {
      const rows = await fetchNewsletters();
      return rows.slice(0, count).map((n) => ({ key: n.slug, title: n.title, text: clip(n.items?.[0]?.heading ?? ""), image: withBackendUrl(n.items?.[0]?.image), href: `/newsletter/${n.slug}`, meta: day(n.createdAt) }));
    }
    case "trainings": {
      const rows = await fetchTrainings();
      return rows.slice(0, count).map((t) => ({ key: t.slug, title: t.title, text: clip(t.summary), image: withBackendUrl(t.image), href: `/trainings/${t.slug}`, meta: t.category }));
    }
    case "consultancy": {
      const rows = (await fetchServices()).filter((s) => s.published).sort((a, b) => a.sortOrder - b.sortOrder);
      return rows.slice(0, count).map((s) => ({ key: s.slug, title: s.title, text: clip(s.summary), image: withBackendUrl(s.image), href: `/consultancy/${s.slug}` }));
    }
    case "careers": {
      const rows = await fetchJobs();
      return rows.slice(0, count).map((j) => ({ key: j.slug, title: j.title, text: clip(j.summary), image: "", href: `/careers/${j.slug}`, meta: j.department }));
    }
    case "programmes": {
      const d = await store<{ programmes?: { id: string; name: string; summary: string; imageUrl: string | null; courseCount: number }[] }>("");
      return (d?.programmes ?? []).slice(0, count).map((p) => ({ key: p.id, title: p.name, text: clip(p.summary ?? ""), image: p.imageUrl ? `/trainings${p.imageUrl}` : "", href: `/trainings/store/programme/${p.id}`, meta: `${p.courseCount} course${p.courseCount === 1 ? "" : "s"}` }));
    }
    case "courses": {
      const d = await store<{ id: string; title: string; summary: string; thumbnail: string | null; level?: string }[]>("/courses");
      return (d ?? []).slice(0, count).map((c) => ({ key: c.id, title: c.title, text: clip(c.summary ?? ""), image: c.thumbnail ?? "", href: `/trainings/store/${c.id}`, meta: c.level }));
    }
    default:
      return [];
  }
}

/** A sliding row of cards from one of the site's own collections. Hides itself when there is nothing to show. */
export function Carousel({ source, count, eyebrow, title, description, viewAllLabel, viewAllHref, autoplay = true }: {
  autoplay?: boolean; source: string; count: number; eyebrow: string; title: string; description: string; viewAllLabel: string; viewAllHref: string;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let off = false;
    setItems(null);
    void load(source, Math.min(Math.max(count || 8, 2), 20)).then((x) => { if (!off) setItems(x); }).catch(() => { if (!off) setItems([]); });
    return () => { off = true; };
  }, [source, count]);

  // Moves by itself, right to left: one card at a time, and back to the first card after the last. Pauses while the visitor points at it,
  // touches it or has a card focused, while the tab is hidden, and never moves for people who asked their device for less motion.
  const paused = useRef(false);
  const count_ = items?.length ?? 0;
  useEffect(() => {
    if (!autoplay || count_ < 2) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const el = track.current;
      if (!el || paused.current || document.hidden) return;
      if (el.scrollWidth <= el.clientWidth + 4) return; // everything already fits: nothing to move
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 6;
      const card = el.querySelector("li")?.getBoundingClientRect().width ?? 280;
      if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: card + 16, behavior: "smooth" });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [autoplay, count_]);

  if (items && items.length === 0) return null;
  const hold = (v: boolean) => () => { paused.current = v; };
  const slide = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * Math.max(track.current.clientWidth * 0.8, 280), behavior: "smooth" });
  const all = viewAllHref || CAROUSEL_SOURCES.find(([v]) => v === source)?.[2] || "";

  return (
    <div>
      <div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{eyebrow}</span>}
            {title && <h2 className="mt-2 text-3xl md:text-4xl">{title}</h2>}
            {description && <p className="mt-3 text-[var(--text-secondary)]">{description}</p>}
          </div>
          <div className="flex items-center gap-2">
            {viewAllLabel && all && <SmartLink href={all} className="mr-2 inline-flex min-h-10 items-center px-1 text-sm font-medium text-[var(--accent)] hover:underline">{viewAllLabel}</SmartLink>}
            <button type="button" onClick={() => slide(-1)} aria-label="Previous" className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)]"><Icon name="chevron-left" size={18} /></button>
            <button type="button" onClick={() => slide(1)} aria-label="Next" className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)]"><Icon name="chevron-right" size={18} /></button>
          </div>
        </div>
        {items === null ? (
          <div className="h-56 animate-pulse rounded-[var(--radius-card)] bg-[var(--surface-sunken)]" />
        ) : (
          <ul ref={track} onMouseEnter={hold(true)} onMouseLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)} onTouchStart={hold(true)} onTouchEnd={() => window.setTimeout(hold(false), 4000)} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:thin] sm:mx-0 sm:px-0">
            {items.map((it) => (
              <li key={it.key} className="w-[17rem] shrink-0 snap-start sm:w-[19rem]">
                <SmartLink href={it.href} className="surface-raised flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-soft)] transition hover:-translate-y-1 hover:border-[var(--accent)]/40">
                  {it.image ? <Image src={it.image} alt="" className="aspect-[16/10] w-full object-cover" /> : <span className="grid aspect-[16/10] w-full place-items-center bg-[var(--surface-sunken)] text-[var(--text-muted)]"><Icon name="image" size={28} /></span>}
                  <span className="flex flex-1 flex-col gap-1.5 p-4">
                    {it.meta && <span className="text-xs font-medium uppercase tracking-wide text-[var(--accent)]">{it.meta}</span>}
                    <span className="line-clamp-2 text-base font-semibold">{it.title}</span>
                    {it.text && <span className="line-clamp-3 text-sm text-[var(--text-secondary)]">{it.text}</span>}
                  </span>
                </SmartLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
