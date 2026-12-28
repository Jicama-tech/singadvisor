import { Link } from "react-router-dom";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeader } from "@/components/ui/Section";

type Offering = {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  cta: string;
  href: string;
  image: string;
  alt: string;
  /** how the picture sits in its frame: photos fill it, illustrations stay whole */
  fit?: "cover" | "contain";
  position?: string;
};

// Trainings opens the course store (a different app under the same domain), so it needs a full page load.
const OFFERINGS: Offering[] = [
  {
    key: "trainings",
    eyebrow: "Trainings",
    title: "Learn skills you can use on Monday",
    body: "Practical programmes for students, corporate teams and professionals, on money, time, leadership and communication. Each one ends with something concrete you can act on.",
    points: ["Student programmes with three levels each", "Live classes, tests and assignments", "Progress you can see, with a real teacher in charge"],
    cta: "Explore trainings",
    href: "/trainings",
    image: "/Images/Trainingimgae/mission.jpg",
    alt: "A trainer presenting a plan to a team around a table",
  },
  {
    key: "events",
    eyebrow: "Events",
    title: "Come for the sessions, stay for the people",
    body: "Masterclasses, bootcamps and community evenings with speakers who work in the field. Small rooms, real questions, and time to talk afterwards.",
    points: ["Upcoming and past events in one place", "Register online in a minute", "Free and paid sessions"],
    cta: "See events",
    href: "/events",
    image: "/Images/Events/Sep-29 (1).jpeg",
    alt: "Poster for a client appreciation event with its speakers",
    position: "top",
  },
  {
    key: "consultancy",
    eyebrow: "Consultancy",
    title: "Fix what training alone cannot",
    body: "Learning strategy, leadership pipelines and team diagnostics. We look for the real constraint, build the plan with your team, and hand it over so you can run it yourselves.",
    points: ["Diagnose, design, deliver, hand over", "Built with your team, not presented to it", "Engagements that end with your people in charge"],
    cta: "Talk to us about consultancy",
    href: "/consultancy",
    image: "/Images/Trainingimgae/consultancy.jpg",
    alt: "Three colleagues in a planning discussion",
  },
  {
    key: "life",
    eyebrow: "Life",
    title: "Protect your family, your income and your legacy",
    body: "Plain-English guides to life cover, wills, Lasting Power of Attorney, CPF and retirement, with Singapore claims data and what other clients choose.",
    points: ["Life cover, critical illness and TPD explained", "Wills, LPA, AMD and nominations", "CPF LIFE, retirement and general insurance"],
    cta: "Read the Life guides",
    href: "/life",
    image: "/Images/life/family-adviser.jpg",
    alt: "A family reviewing their protection plan with an adviser",
  },
  {
    key: "careers",
    eyebrow: "Careers",
    title: "Do work that makes learning stick",
    body: "We are a small team hiring facilitators, designers and operators who care about whether the learning actually works. Come and build it with us.",
    points: ["Open roles listed with pay and work mode", "A small team where your work is seen", "Apply online in a few minutes"],
    cta: "View open roles",
    href: "/careers",
    image: "/Images/Trainingimgae/career.jpg",
    alt: "Two colleagues reviewing a chart on a laptop",
  },
  {
    key: "insights",
    eyebrow: "Blog and newsletter",
    title: "Ideas worth reading, every month",
    body: "Short, practical writing on learning, money and work, plus a monthly newsletter that gathers the best of it in one place.",
    points: ["Articles on learning, money and careers", "A newsletter issue every month", "Links to the sources behind each piece"],
    cta: "Read the blog",
    href: "/blog",
    image: "/Images/Trainingimgae/comunicat.jpg",
    alt: "Illustration of a team presenting ideas on a board",
    fit: "contain",
  },
];

const ctaClass =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-6 text-[0.9375rem] font-medium text-[var(--accent-foreground)] shadow-[var(--shadow-soft)] transition-all duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98]";

/**
 * Everything SingAdvisor does, one row each. Rows alternate: the first has its picture on the right,
 * the next on the left, and so on. On phones the picture always sits above the words.
 */
export function OfferingsSection() {
  return (
    <Section>
      <SectionHeader
        align="center"
        eyebrow="What we do"
        title="Everything in one place"
        description="Learning, events, consultancy, life planning and careers: pick where you want to start."
      />
      <div className="mt-14 space-y-16 md:space-y-24">
        {OFFERINGS.map((o, i) => {
          const pictureRight = i % 2 === 0;
          return (
            <div key={o.key} className="grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
              <div className={`overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-soft)] ${o.fit === "contain" ? "surface-sunken p-6" : ""} ${pictureRight ? "md:order-2" : "md:order-1"}`}>
                <Image
                  src={o.image}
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
