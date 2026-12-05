import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Marquee } from "@/components/ui/Marquee";
import { tipForToday } from "@/components/home/DailyTip";
import { fetchHomeConfig } from "@/lib/homeConfig";

const KEY = "singadvisor.tip.dismissed";
const today = () => new Date().toISOString().slice(0, 10);

/** The admin's tips, kept for the life of the page. Every public page renders
 * its own copy of this bar, so without a cache each navigation re-fetched them
 * and the bar popped in late, shoving the page down. */
let cachedTips: string[] | null = null;

/** A slim bar across the very top of every public page, scrolling the tip of the
 * day right to left (edited in Settings -> Homepage). A visitor can close it; it stays closed
 * until the next day's tip. */
export function AnnouncementBar() {
  // Rendered from the first paint (built-in tips until the admin's arrive), so
  // the bar never appears after the page and never shifts the content.
  const [tip, setTip] = useState<string>(() => tipForToday(new Date(), cachedTips && cachedTips.length > 0 ? cachedTips : undefined));
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY) === today();
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (cachedTips) return;
    let cancelled = false;
    void fetchHomeConfig().then((c) => {
      cachedTips = c.tips;
      if (!cancelled) setTip(tipForToday(new Date(), c.tips.length > 0 ? c.tips : undefined));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (hidden) return null;

  return (
    <div role="region" aria-label="Tip of the day" className="relative bg-[var(--accent)] text-white">
      {/* Scrolls right to left, endlessly; pauses on hover and stands still for
          visitors who ask for reduced motion (both handled by Marquee's CSS). */}
      <Marquee className="min-h-10 pr-10" speed={60} ariaLabel={`Tip of the day: ${tip}`}>
        <span className="flex shrink-0 items-center gap-2 whitespace-nowrap px-10 py-2 text-sm">
          <Icon name="sparkles" size={15} className="shrink-0" />
          <span className="font-semibold">Tip of the day:</span>
          <span className="italic">“{tip}”</span>
        </span>
      </Marquee>
      <button
        type="button"
        aria-label="Close tip"
        onClick={() => {
          setHidden(true);
          try {
            localStorage.setItem(KEY, today());
          } catch {
            /* closes for this page view only */
          }
        }}
        className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full hover:bg-white/20"
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  );
}
