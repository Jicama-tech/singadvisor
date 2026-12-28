import { Link } from "react-router-dom";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeader } from "@/components/ui/Section";
import { mergeOfferings, type OfferingEdit } from "@/lib/offerings";
import { withBackendUrl } from "@/lib/media-url";

const ctaClass =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-6 text-[0.9375rem] font-medium text-[var(--accent-foreground)] shadow-[var(--shadow-soft)] transition-all duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98]";

/**
 * Everything SingAdvisor does, one row each. Rows alternate: the first has its picture on the right,
 * the next on the left, and so on. On phones the picture always sits above the words.
 */
export function OfferingsSection({ edits }: { edits?: OfferingEdit[] }) {
  const offerings = mergeOfferings(edits);
  if (offerings.length === 0) return null;
  return (
    <Section>
      <SectionHeader
        align="center"
        eyebrow="What we do"
        title="Everything in one place"
        description="Learning, events, consultancy, life planning and careers: pick where you want to start."
      />
      <div className="mt-14 space-y-16 md:space-y-24">
        {offerings.map((o, i) => {
          const pictureRight = i % 2 === 0;
          return (
            <div key={o.key} className="grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
              <div className={`overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-soft)] ${o.fit === "contain" ? "surface-sunken p-6" : ""} ${pictureRight ? "md:order-2" : "md:order-1"}`}>
                <Image
                  src={o.image.startsWith("/uploads/") ? withBackendUrl(o.image) : o.image}
                  alt={o.alt}
                  className={`aspect-[4/3] w-full ${o.fit === "contain" ? "object-contain" : "object-cover"}`}
                  style={o.position ? { objectPosition: o.position } : undefined}
                />
              </div>
              <div className={`space-y-4 ${pictureRight ? "md:order-1" : "md:order-2"}`}>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{o.eyebrow}</span>
                <h3 className="text-2xl md:text-3xl">{o.title}</h3>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">{o.body}</p>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                  {o.points.map((p) => (
                    <li key={p} className="flex gap-2">
                      <Icon name="check" size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  {o.href === "/trainings" ? (
                    <a href={o.href} className={ctaClass}>{o.cta} <Icon name="arrow-right" size={16} /></a>
                  ) : (
                    <Link to={o.href} className={ctaClass}>{o.cta} <Icon name="arrow-right" size={16} /></Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
