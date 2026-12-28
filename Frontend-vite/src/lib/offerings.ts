/**
 * The rows of the homepage's "Everything in one place" section: the site's own wording, plus the edits an admin
 * makes in Settings -> Homepage. A blank edit means the wording below; `show: false` hides a row.
 */
export type OfferingEdit = {
  key: string; show?: boolean; eyebrow?: string; title?: string; body?: string; points?: string[]; cta?: string; href?: string; image?: string; alt?: string;
};

export type Offering = {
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
export const DEFAULT_OFFERINGS: Offering[] = [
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


/** The rows to show: each default row with its saved edit laid over it, hidden rows dropped. */
export function mergeOfferings(edits: OfferingEdit[] | undefined): Offering[] {
  return DEFAULT_OFFERINGS.flatMap((d) => {
    const e = edits?.find((x) => x.key === d.key);
    if (!e) return [d];
    if (e.show === false) return [];
    const points = (e.points ?? []).filter((p) => p.trim());
    return [{
      ...d,
      eyebrow: e.eyebrow?.trim() || d.eyebrow,
      title: e.title?.trim() || d.title,
      body: e.body?.trim() || d.body,
      points: points.length ? points : d.points,
      cta: e.cta?.trim() || d.cta,
      href: e.href?.trim() || d.href,
      image: e.image?.trim() || d.image,
      // a new picture needs its own description, and the old one would be wrong for it
      alt: e.alt?.trim() || (e.image?.trim() ? e.title?.trim() || d.title : d.alt),
      fit: e.image?.trim() ? "cover" : d.fit,
      position: e.image?.trim() ? undefined : d.position,
    }];
  });
}
