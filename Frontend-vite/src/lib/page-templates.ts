import type { Block } from "@/lib/blocks";
import { LIFE_BLOCKS } from "@/lib/life-blocks";
import { resolveAbout, splitParagraphs, type AboutContent } from "@/lib/aboutContent";
import { fetchLandingSections } from "@/lib/landing-client";
import { LANDING_DEFAULT_ORDER } from "@/lib/landing-defaults";

/** The pages that can be turned into editable blocks in one click, with what to say about it. */
export const TEMPLATE_PAGES: Record<string, { label: string; note: string }> = {
  life: { label: "Life", note: "Every heading, paragraph, table, chart, picture and button on the Life page becomes its own block that you can edit, reorder, hide or delete." },
  home: { label: "Home", note: "Each section of the homepage becomes its own block. You can then put your own text, pictures, videos and carousels between them, or hide and reorder them. The live sections keep updating by themselves." },
  events: { label: "Events", note: "The banner and the events list become separate blocks, so you can add your own text, pictures and carousels around them." },
  consultancy: { label: "Consultancy", note: "The services, the \"how we work\" steps and the enquiry form become blocks. The wording and the picture are yours to edit. The live service cards keep updating by themselves." },
  careers: { label: "Careers", note: "The open roles and the \"what you're signing up for\" cards become blocks. The wording is yours to edit. The live job list keeps updating by themselves." },
  blog: { label: "Blog", note: "The banner and the articles list become separate blocks, so you can add your own text, pictures and carousels around them." },
  newsletter: { label: "Newsletter", note: "The banner and the issues list become separate blocks, so you can add your own text, pictures and carousels around them." },
  about: { label: "About", note: "The wording and pictures now in Settings → About become blocks that you can edit, reorder, hide or delete here. The team stays linked to Settings → About." },
};

const b = (id: string, type: Block["type"], props: Record<string, unknown>): Block => ({ id, type, visible: true, props });

/** The About page as blocks, from the wording it shows today (Settings → About overrides included). */
function aboutBlocks(a: AboutContent): Block[] {
  return [
    b("about-hero", "hero", { eyebrow: a.heroEyebrow, title: a.heroTitle, text: a.heroDescription, align: "left" }),
    b("about-story", "imageText", { eyebrow: a.storyEyebrow, title: a.storyTitle, body: splitParagraphs(a.story).join("\n\n"), image: a.storyImage1, image2: a.storyImage2, alt: "A SingAdvisor facilitator leading a session", side: "right", above: "section", below: "section" }),
    b("about-mission", "cards", { columns: "2", size: "large", above: "section", below: "section", tone: "sunken", title: "", eyebrow: "", description: "", items: [
      { image: a.missionImage, kicker: a.missionLabel, title: a.missionTitle, body: a.missionBody },
      { image: a.visionImage, kicker: a.visionLabel, title: a.visionTitle, body: a.visionBody },
    ] }),
    b("about-principles-head", "text", { style: "section", align: "center", eyebrow: a.principlesEyebrow, title: a.principlesTitle, body: a.principlesDescription, above: "section", below: "tight" }),
    b("about-principles", "cards", { columns: "2", size: "large", above: "group", below: "section", title: "", eyebrow: "", description: "", items: [1, 2, 3, 4].map((n) => ({
      kicker: `0${n}`, title: (a as unknown as Record<string, string>)[`principle${n}Title`], body: (a as unknown as Record<string, string>)[`principle${n}Body`],
    })) }),
    b("about-team", "team", { eyebrow: a.teamEyebrow, title: a.teamTitle, tone: "sunken", above: "section", below: "section" }),
    b("about-cta", "cta", { look: "dark", title: a.ctaTitle, text: a.ctaBody, primaryLabel: "Get in touch", primaryHref: "/contact", secondaryLabel: "See open roles", secondaryHref: "/careers", above: "section", below: "section" }),
  ];
}

/** One of the page's own sections (a live list, the top banner, ...) as a block. `bare` drops the section's own heading, which is then a text block. */
const part = (id: string, name: string, extra: Record<string, unknown> = {}): Block => b(`p-${name}`, "builtin", { part: name, ...extra });

const CONSULTANCY_PHASES = [
  ["01", "Diagnose", "Interviews, observation and whatever data you already have. We aim to find the actual constraint, which is usually not the one you were told about."],
  ["02", "Design", "A plan built with your team rather than presented to them — because the version they helped write is the version that gets implemented."],
  ["03", "Deliver", "We do the parts that need outside facilitation and coach your people through the parts that do not."],
  ["04", "Hand over", "Documentation, templates and trained internal owners. The engagement ends; the capability stays."],
];
const CAREER_VALUES = [
  ["We measure what changed", "Satisfaction scores are easy. We hold ourselves to whether behaviour was different six months later, and we design the work around that."],
  ["Small team, real ownership", "There is no layer between you and the client. You will own a workstream end to end and see the effect of your decisions."],
  ["We say no to bad-fit work", "We turn down engagements we do not think will work. It costs us revenue and it is the reason people trust our recommendations."],
  ["Learning is the job", "Everyone gets an annual development budget and free access to every programme we run. It would be strange if we did not."],
];

function pageBlocks(slug: string): Block[] | null {
  switch (slug) {
    case "events":
    case "blog":
    case "newsletter":
      return [part("hero", "hero"), part("list", "list")];
    case "consultancy":
      return [
        part("hero", "hero"),
        b("c-services-head", "text", { style: "section", eyebrow: "Services", title: "Four ways we engage", body: "Each starts with a diagnostic and ends with your team owning the outcome.", anchor: "services", above: "section", below: "tight" }),
        part("services", "services", { bare: true, above: "group", below: "section" }),
        b("c-how", "imageText", { eyebrow: "How we work", title: "Four phases, no surprises", body: "You will know at the outset what each phase produces and what it costs. If we conclude partway through that you do not need us, we will say so.", image: "/Images/Trainingimgae/Tech-Budget-1.png", alt: "A consultant and client team reviewing a capability roadmap", side: "left", tone: "sunken", above: "section", below: "tight" }),
        b("c-phases", "cards", { columns: "2", size: "", tone: "sunken", above: "group", below: "section", title: "", eyebrow: "", description: "", items: CONSULTANCY_PHASES.map(([k, t, body]) => ({ kicker: k, title: t, body })) }),
        b("c-enquire-head", "text", { style: "section", eyebrow: "Start a conversation", title: "Tell us what's happening", body: "The first call is free and diagnostic — we are trying to work out whether we can help, not to sell you a package.", anchor: "enquire", above: "section", below: "tight" }),
        b("c-enquire-points", "text", { title: "", body: "- A 45-minute call with the consultant who would run the work\n- An honest read on whether this is a problem we can solve\n- A written scope and price before you commit to anything", above: "tight", below: "tight" }),
        part("enquiry", "enquiry", { bare: true, above: "group", below: "section" }),
      ];
    case "careers":
      return [
        part("hero", "hero"),
        b("k-open-head", "text", { style: "section", eyebrow: "Open roles", title: "Come and work with us", body: "Don't see your role? Write to us anyway — we hire when we meet the right person.", anchor: "openings", above: "section", below: "tight" }),
        part("openings", "openings", { bare: true, above: "group", below: "section" }),
        b("k-why-head", "text", { style: "section", align: "center", eyebrow: "Working here", title: "What you're signing up for", body: "", tone: "sunken", above: "section", below: "tight" }),
        b("k-why", "cards", { columns: "2", size: "", tone: "sunken", above: "group", below: "section", title: "", eyebrow: "", description: "", items: CAREER_VALUES.map(([t, body]) => ({ title: t, body })) }),
      ];
    default:
      return null;
  }
}

/** The starting blocks for a page, or null if it has none. About reads its live wording first. */
export async function templateBlocks(slug: string): Promise<Block[] | null> {
  if (slug === "home") {
    // one block per section, in the order the Landing page admin has them now
    let keys: string[] = LANDING_DEFAULT_ORDER;
    try { const rows = await fetchLandingSections(); if (rows.length) keys = rows.map((r) => r.key); } catch { /* the default order is used */ }
    return keys.map((k) => part(k, k));
  }
  const own = pageBlocks(slug);
  if (own) return own;
  if (slug === "life") return structuredClone(LIFE_BLOCKS);
  if (slug === "about") {
    let overrides: Partial<Record<string, string>> | undefined;
    try {
      const res = await fetch(`${__API_URL__}/settings/public`);
      if (res.ok) overrides = ((await res.json()) as { about?: Partial<Record<string, string>> }).about;
    } catch { /* the shipped wording is used */ }
    return aboutBlocks(resolveAbout(overrides));
  }
  return null;
}
