import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { tipForToday } from "@/components/home/DailyTip";
import { fetchHomeConfig } from "@/lib/homeConfig";

const KEY = "singadvisor.tip.dismissed";
const today = () => new Date().toISOString().slice(0, 10);

/** A slim bar across the very top of every public page carrying the tip of the
 * day (edited in Settings -> Homepage). A visitor can close it; it stays closed
 * until the next day's tip. */
export function AnnouncementBar() {
  const [tip, setTip] = useState<string | null>(null);
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY) === today();
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let cancelled = false;
    void fetchHomeConfig().then((c) => !cancelled && setTip(tipForToday(new Date(), c.tips.length > 0 ? c.tips : undefined)));
    return () => {
      cancelled = true;
    };
  }, []);

  if (hidden || !tip) return null;

  return (
    <div role="region" aria-label="Tip of the day" className="relative bg-[var(--accent)] text-white">
      <p className="container-page flex items-center justify-center gap-2 py-2 pr-10 text-center text-sm">
        <Icon name="sparkles" size={15} className="hidden shrink-0 sm:block" />
        <span><span className="font-semibold">Tip of the day:</span> <span className="italic">“{tip}”</span></span>
      </p>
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
