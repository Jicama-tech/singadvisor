import type { ReactNode } from "react";

/**
 * A page's own content is cut into named sections ("parts"). Left alone, a page shows all its parts in order, exactly as it is built.
 * Once the admin turns it into blocks, each part is a block of its own (the live lists keep working), and the fixed wording and
 * pictures become ordinary text, picture and card blocks that can be edited, moved, hidden or deleted.
 */
export type PagePart = {
  id: string;
  label: string;
  node: ReactNode;
  /** The same section without its heading, for when the heading is its own text block. */
  bare?: ReactNode;
};

/** What each page's top banner says as shipped, shown in the editor so an admin sees what they are changing. */
export const PAGE_BANNERS: Record<string, { eyebrow: string; title: string; description: string }> = {
  events: { eyebrow: "Events", title: "Show up, learn something, meet someone", description: "Half-day masterclasses, full-day bootcamps and evening gatherings. Most are free; the paid ones are priced to cover the room and the food." },
  consultancy: { eyebrow: "Consultancy", title: "When training alone won't fix it", description: "Sometimes the gap is not skills — it is structure, incentives or trust. We diagnose what is actually happening, build the fix with your team, and hand it over so it does not depend on us." },
  careers: { eyebrow: "Careers", title: "Help us make learning that actually lands", description: "We're a small team in Singapore with more demand than capacity. If you care about whether the training worked — not just whether it was well received — we should talk." },
  blog: { eyebrow: "Blog", title: "What we've learned doing the work", description: "Notes from our facilitators and consultants — what worked, what didn't, and the things we changed our minds about." },
  contact: { eyebrow: "Contact", title: "Tell us what you're trying to change", description: "Whether it's a programme for your team, a place at an event, a consultancy engagement or a question about a role — this reaches us either way." },
  newsletter: { eyebrow: "Newsletter", title: "Notes worth a few minutes", description: "Short issues we send out as we learn things worth sharing — no fluff, just what's useful." },
};

const HERO = "Top banner (the title and intro at the top)";
/** The names of each page's own sections, for the editor (the page files carry the same names). */
export const PART_LABELS: Record<string, Record<string, string>> = {
  home: { hero: "Top banner (hero)", stats: "Numbers", pillars: "Pillars", trainings: "Trainings (live)", events: "Events (live)", consultancy: "Consultancy", careers: "Careers (live)", blog: "Blog (live)", offerings: "Everything in one place", cta: "Closing call to action" },
  events: { hero: HERO, list: "Events list with filters (live)" },
  blog: { hero: HERO, list: "Articles with search and filters (live)" },
  newsletter: { hero: HERO, list: "Newsletter issues (live)" },
  careers: { hero: HERO, openings: "Open roles with filters (live)", values: "\"What you're signing up for\" section" },
  consultancy: { hero: HERO, services: "Services (live)", process: "\"How we work\" section", enquiry: "Enquiry form (live)" },
};
