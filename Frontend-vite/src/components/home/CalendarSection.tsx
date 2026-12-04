import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { PhoneField } from "@/components/ui/PhoneField";
import { Section, SectionHeader } from "@/components/ui/Section";
import { Input } from "@/components/ui/Field";
import { cn, formatTimeRange } from "@/lib/utils";
import { fetchTakenSlots, type HomeConfig } from "@/lib/homeConfig";
import type { EventCardData } from "@/components/cards/EventCard";


const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const slotLabel = (h: number) => `${h > 12 ? h - 12 : h}:00 ${h >= 12 ? "pm" : "am"}`;

/** Hours offered on a day (before subtracting held slots): the admin's weekly
 * hours, nothing on a day off, and only from tomorrow to the booking window. */
function hoursFor(day: Date, today: Date, cfg: HomeConfig): number[] {
  const diff = Math.round((day.getTime() - today.getTime()) / 86_400_000);
  if (diff < 1 || diff > cfg.windowDays) return [];
  if (cfg.daysOff.includes(keyOf(day))) return [];
  return cfg.weeklyHours[(day.getDay() + 6) % 7] ?? [];
}

export function CalendarSection({ events, config }: { events: EventCardData[]; config: HomeConfig }) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<Date | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [state, setState] = useState<{ pending: boolean; error: string; done: boolean }>({ pending: false, error: "", done: false });

  /** "YYYY-MM-DD|hour" keys already requested by someone else. */
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [refresh, setRefresh] = useState(0);
  const takenFrom = keyOf(today);
  useEffect(() => {
    let cancelled = false;
    const to = new Date(today);
    to.setDate(to.getDate() + config.windowDays);
    void fetchTakenSlots(takenFrom, keyOf(to)).then((s) => !cancelled && setTaken(s));
    return () => {
      cancelled = true;
    };
  }, [takenFrom, today, config.windowDays, refresh]);

  const byDay = useMemo(() => {
    const map = new Map<string, EventCardData[]>();
    for (const e of events) {
      const start = new Date(e.startDate);
      const end = new Date(e.endDate || e.startDate);
      // A multi-day event marks every day it covers (capped, for bad data).
      for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()), n = 0; d <= end && n < 31; d.setDate(d.getDate() + 1), n++) {
        const k = keyOf(d);
        map.set(k, [...(map.get(k) ?? []), e]);
      }
    }
    return map;
  }, [events]);

  const first = month;
  const lead = (first.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];

  const selectedEvents = selected ? byDay.get(keyOf(selected)) ?? [] : [];
  const freeHours = selected ? hoursFor(selected, today, config).filter((h) => !taken.has(`${keyOf(selected)}|${h}`)) : [];
  const canBook = freeHours.length > 0;

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!selected || slot === null) return;
    const form = new FormData(ev.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const topic = String(form.get("topic") ?? "").trim();
    setState({ pending: true, error: "", done: false });
    try {
      const res = await fetch(`${__API_URL__}/consultations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: keyOf(selected),
          hour: slot,
          name,
          email,
          ...(phone ? { phone } : {}),
          ...(topic ? { topic } : {}),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        const msg = Array.isArray(body?.message) ? body?.message[0] : body?.message;
        if (res.status === 409) {
          setSlot(null);
          setRefresh((n) => n + 1);
        }
        throw new Error(msg || "We could not send your request.");
      }
      setRefresh((n) => n + 1);
      setState({ pending: false, error: "", done: true });
    } catch (err) {
      setState({ pending: false, error: err instanceof Error ? err.message : "We could not send your request.", done: false });
    }
  }

  return (
    <Section id="calendar" tone="sunken">
      <SectionHeader
        eyebrow="Calendar"
        title="Events and consultations at a glance"
        description="See what is coming up, then pick a time to speak with Mr Venkat. Choose a weekday to enquire or request a slot."
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() - 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--surface-sunken)]">
              <Icon name="chevron-left" size={18} />
            </button>
            <h3 className="text-lg">{first.toLocaleDateString("en-SG", { month: "long", year: "numeric" })}</h3>
            <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() + 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--surface-sunken)]">
              <Icon name="chevron-right" size={18} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-[var(--text-muted)]">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <span key={`b${i}`} />;
              const k = keyOf(d);
              const has = byDay.has(k);
              const open = hoursFor(d, today, config).some((h) => !taken.has(`${k}|${h}`));
              const isSel = selected && keyOf(selected) === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSelected(d);
                    setSlot(null);
                    setState({ pending: false, error: "", done: false });
                  }}
                  aria-pressed={!!isSel}
                  aria-label={`${d.toDateString()}${has ? ", has an event" : ""}${open ? ", consultation slots available" : ""}`}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition-colors",
                    isSel ? "bg-[var(--accent)] font-semibold text-white" : "hover:bg-[var(--surface-sunken)]",
                    !isSel && keyOf(today) === k && "ring-1 ring-[var(--accent)]",
                    !isSel && !open && !has && "text-[var(--text-muted)]",
                  )}
                >
                  {d.getDate()}
                  <span className="absolute bottom-1.5 flex gap-0.5">
                    {has && <span className={cn("h-1.5 w-1.5 rounded-full", isSel ? "bg-white" : "bg-[var(--accent)]")} />}
                    {open && <span className={cn("h-1.5 w-1.5 rounded-full border", isSel ? "border-white" : "border-[var(--accent)]")} />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Event</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full border border-[var(--accent)]" /> Consultation available</span>
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)] md:p-6">
          {!selected ? (
            <p className="text-[var(--text-secondary)]">Select a day on the calendar to see events and available consultation times.</p>
          ) : (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg">{selected.toLocaleDateString("en-SG", { weekday: "long", day: "numeric", month: "long" })}</h3>

              {selectedEvents.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {selectedEvents.map((e) => (
                    <li key={e.slug}>
                      <Link to={`/events/${e.slug}`} className="block rounded-xl border border-[var(--border-subtle)] p-3 transition-colors hover:border-[var(--accent)]">
                        <p className="font-medium text-[var(--text-primary)]">{e.title}</p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{formatTimeRange(e.startDate, e.endDate)}{e.venue ? ` · ${e.venue}` : ""}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No events on this day.</p>
              )}

              {canBook || state.done ? (
                state.done ? (
                  <div className="rounded-xl bg-[var(--accent-soft)] p-4 text-sm text-[var(--accent-on-soft)]" role="status">
                    <p className="font-semibold">Request sent.</p>
                    <p className="mt-1">We will confirm your {slot !== null ? slotLabel(slot) : ""} slot by email or WhatsApp shortly.</p>
                  </div>
                ) : (
                  <form onSubmit={submit} className="flex flex-col gap-3">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Consult Mr Venkat — pick a time</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Available times">
                      {freeHours.map((h) => (
                        <button key={h} type="button" onClick={() => setSlot(h)} aria-pressed={slot === h} className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", slot === h ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border-strong)] hover:border-[var(--accent)]")}>
                          {slotLabel(h)}
                        </button>
                      ))}
                    </div>
                    {slot !== null && (
                      <>
                        <Input name="name" required minLength={2} placeholder="Your name" autoComplete="name" aria-label="Your name" />
                        <Input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" />
                        <PhoneField name="phone" label="Contact number" hint="Optional" />
                        <Input name="topic" placeholder="What would you like to discuss? (optional)" aria-label="Topic" maxLength={300} />
                        {state.error && <p className="text-sm text-[var(--danger,#d6453d)]" role="alert">{state.error}</p>}
                        <button type="submit" disabled={state.pending} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[0.9375rem] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
                          {state.pending ? "Sending…" : `Request ${slotLabel(slot)}`}
                        </button>
                        <p className="text-xs text-[var(--text-muted)]">This is a request — we confirm the time with you before it is final.</p>
                      </>
                    )}
                  </form>
                )
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  No consultation times are open on this day (they run from tomorrow, up to {config.windowDays} days ahead). Pick another day, or{" "}
                  <Link to="/contact" className="text-[var(--accent)] underline-offset-2 hover:underline">send an enquiry</Link>.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
