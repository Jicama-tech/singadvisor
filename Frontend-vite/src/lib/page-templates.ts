import type { Block } from "@/lib/blocks";
import { LIFE_BLOCKS } from "@/lib/life-blocks";
import { resolveAbout, splitParagraphs, type AboutContent } from "@/lib/aboutContent";

/** The pages that can be turned into editable blocks in one click, with what to say about it. */
export const TEMPLATE_PAGES: Record<string, { label: string; note: string }> = {
  life: { label: "Life", note: "Every heading, paragraph, table, chart, picture and button on the Life page becomes its own block that you can edit, reorder, hide or delete." },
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

/** The starting blocks for a page, or null if it has none. About reads its live wording first. */
export async function templateBlocks(slug: string): Promise<Block[] | null> {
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
