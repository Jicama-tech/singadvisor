import { useEffect, useMemo, useState, type ReactNode } from "react";
import { EditablePage } from "@/components/blocks/EditablePage";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import MarketingShell from "@/components/site/MarketingShell";
import { EventCard } from "@/components/cards/EventCard";
import { EmptyState, PageHero } from "@/components/ui/Section";
import {
  fetchPublishedEvents,
  toEventCardData,
  type EventRow,
} from "@/lib/events-client";
import { cn } from "@/lib/utils";

type Filter = "all" | "upcoming" | "past";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
];

const EMPTY: Record<Filter, { title: string; description: string }> = {
  all: { title: "Nothing scheduled right now", description: "We're planning the next round. Join the newsletter and you'll hear about it first." },
  upcoming: { title: "No upcoming events", description: "We're planning the next round. Join the newsletter and you'll hear about it first." },
  past: { title: "No past events yet", description: "Once events have taken place they'll be archived here." },
};

// Same rule as the card badge (EventCard): an event is over once its END has
// passed. One that has started but not ended is still "upcoming" here, so it
// stays in the list people look at first (there is no separate "present" tab).
function phaseOf(e: EventRow, now: number): Exclude<Filter, "all"> {
  const end = new Date(e.endDate || e.startDate).getTime();
  return end < now ? "past" : "upcoming";
}

export default function EventsIndex() {
  const [searchParams] = useSearchParams();
  const asked = searchParams.get("show");
  // No filter chosen = every event. (?show=past from older links still works.)
  // (?show=present from older links now means upcoming.)
  const filter: Filter = asked === "present" ? "upcoming" : FILTERS.some((f) => f.key === asked) ? (asked as Filter) : "all";

  const [all, setAll] = useState<EventRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // includePast returns every published event, past included.
      const events = await fetchPublishedEvents({ includePast: true });
      if (!cancelled) setAll(events);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const data = useMemo(() => {
    if (!all) return null;
    const now = Date.now();
    const tagged = all.map((e) => ({ e, phase: phaseOf(e, now) }));
    const counts = {
      all: tagged.length,
      upcoming: tagged.filter((t) => t.phase === "upcoming").length,
      past: tagged.filter((t) => t.phase === "past").length,
    } satisfies Record<Filter, number>;
    const start = (e: EventRow) => new Date(e.startDate).getTime();
    // What's on or coming (soonest start first, so an event under way leads), then the past (newest first).
    const rank = { upcoming: 0, past: 1 } as const;
    const events = tagged
      .filter((t) => filter === "all" || t.phase === filter)
      .sort((a, b) =>
        rank[a.phase] - rank[b.phase] ||
        (a.phase === "past" ? start(b.e) - start(a.e) : start(a.e) - start(b.e)),
      )
      .map((t) => t.e);
    return { events, counts };
  }, [all, filter]);

  if (!data) {
    return (
      <MarketingShell>
        <div className="container-page py-24">
          <div className="h-6 w-1/3 animate-pulse rounded bg-[var(--surface-sunken)]" />
        </div>
      </MarketingShell>
    );
  }

  return (
    <MarketingShell>
      <EditablePage
        slug="events"
        head={
          <>
      <Helmet>
        <title>Events — SingAdvisor</title>
        <meta
          name="description"
          content="Masterclasses, bootcamps and community evenings hosted by SingAdvisor across Singapore."
        />
      </Helmet>
          </>
        }
        parts={[
          { id: "hero", label: "Top banner (the title and intro at the top)", node: (
            <>
      <PageHero
        art="events"
        eyebrow="Events"
        title="Show up, learn something, meet someone"
        description="Half-day masterclasses, full-day bootcamps and evening gatherings. Most are free; the paid ones are priced to cover the room and the food."
      />
            </>
          ) },
          { id: "list", label: "Events list with filters (live)", node: (
            <>

      <div className="container-page py-12 md:py-16">
        <nav
          aria-label="Filter events"
          className="inline-flex rounded-full surface-sunken p-1"
        >
          {FILTERS.map((f) => (
            <Tab
              key={f.key}
              to={f.key === "all" ? "/events" : `/events?show=${f.key}`}
              active={filter === f.key}
            >
              {f.label} ({data.counts[f.key]})
            </Tab>
          ))}
        </nav>

        {data.events.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title={EMPTY[filter].title}
              description={EMPTY[filter].description}
              action={
                filter !== "all" ? (
                  <Link
                    to="/events"
                    className="text-sm font-medium text-[var(--accent)] hover:underline"
                  >
                    See all events
                  </Link>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.events.map((e) => (
              <EventCard key={e._id} event={toEventCardData(e)} />
            ))}
          </div>
        )}
      </div>
            </>
          ) },
        ]}
      />
    </MarketingShell>
  );
}

function Tab({
  to,
  active,
  children,
}: {
  to: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full px-5 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-[var(--shadow-soft)]"
          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
      )}
    >
      {children}
    </Link>
  );
}
