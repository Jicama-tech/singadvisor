import { Icon } from "@/components/ui/Icon";
import { Marquee } from "@/components/ui/Marquee";

/** The tip of the day, scrolling right to left along the bottom of the hero.
 * Pauses on hover and stands still under reduced motion (Marquee's CSS). */
export function HeroTip({ tip }: { tip: string }) {
  return (
    <div role="region" aria-label="Tip of the day" className="absolute inset-x-0 bottom-0 z-10 border-t border-white/15 bg-black/35 text-white backdrop-blur">
      <Marquee className="min-h-10" speed={60} ariaLabel={`Tip of the day: ${tip}`}>
        <span className="flex shrink-0 items-center gap-2 whitespace-nowrap px-10 py-2 text-sm">
          <Icon name="sparkles" size={15} className="shrink-0 text-[var(--color-teal-300)]" />
          <span className="font-semibold text-[var(--color-teal-300)]">Tip of the day:</span>
          <span className="italic">“{tip}”</span>
        </span>
      </Marquee>
    </div>
  );
}
