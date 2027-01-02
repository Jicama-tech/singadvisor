import { useEffect, useState } from "react";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export type Slide = { src: string; caption: string };

const INTERVAL_MS = 5000;

/** Auto-advancing photo slideshow for the hero's right-hand side. Pauses on
 * hover/focus, and does not auto-advance for visitors who ask for reduced
 * motion. Renders nothing when there are no photos to show. */
export function HeroSlideshow({ slides, className }: { slides: Slide[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;
  const go = (n: number) => setIndex(((n % count) + count) % count);

  return (
    <div
      className={cn("relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)] ring-1 ring-white/15", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos from our events and programmes"
    >
      {slides.map((s, i) => (
        <figure
          key={s.src}
          aria-hidden={i !== index}
          className={cn("absolute inset-0 transition-opacity duration-700", i === index ? "opacity-100" : "pointer-events-none opacity-0")}
        >
          <Image src={s.src} alt={i === index ? s.caption : ""} fill className="object-cover" loading={i === 0 ? "eager" : "lazy"} />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-10 pt-12 text-sm font-medium text-white">
            {s.caption}
          </figcaption>
        </figure>
      ))}

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60">
            <Icon name="chevron-left" size={18} />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60">
            <Icon name="chevron-right" size={18} />
          </button>
          <div className="absolute inset-x-0 bottom-0 flex justify-center">
            {slides.map((s, i) => (
              <button key={s.src} type="button" onClick={() => go(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === index} className="group grid h-8 place-items-center px-[7px]"><span className={cn("block h-1.5 rounded-full transition-all", i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 group-hover:bg-white/80")} /></button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
