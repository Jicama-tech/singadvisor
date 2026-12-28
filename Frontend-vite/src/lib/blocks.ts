/**
 * The page builder's blocks: what each kind is called, what an admin can fill in, and what a fresh one starts with.
 * The admin form is generated from `fields`, and the public renderer (components/blocks) reads the same prop names.
 * Block content is plain text and addresses only (the server rejects anything else).
 */
export type BlockType =
  | "builtin" | "hero" | "text" | "image" | "video" | "imageText" | "cards" | "stats" | "faq" | "gallery" | "cta" | "carousel" | "spacer";

export type Block = { id: string; type: BlockType; visible: boolean; props: Record<string, unknown> };

export type FieldKind = "text" | "long" | "link" | "image" | "video" | "select" | "number" | "list";
export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  options?: [string, string][];
  /** For a list: the fields of each item and what to call one. */
  itemFields?: Field[];
  itemLabel?: string;
  min?: number;
  max?: number;
};

export type BlockDef = { label: string; hint: string; fields: Field[]; defaults: Record<string, unknown> };

const LINK = "A page on this site (like /events), or a full https:// address.";
const buttons = (a = "primary", b = "secondary"): Field[] => [
  { key: `${a}Label`, label: "Button label", kind: "text" },
  { key: `${a}Href`, label: "Button link", kind: "link", hint: LINK },
  { key: `${b}Label`, label: "Second button label", kind: "text" },
  { key: `${b}Href`, label: "Second button link", kind: "link" },
];

export const CAROUSEL_SOURCES: [string, string, string][] = [
  ["events", "Events", "/events"],
  ["blog", "Blog posts", "/blog"],
  ["newsletter", "Newsletter issues", "/newsletter"],
  ["trainings", "SingAdvisor trainings", "/trainings"],
  ["programmes", "Training programmes (OBIES)", "/trainings"],
  ["courses", "Training courses (OBIES)", "/trainings"],
  ["consultancy", "Consultancy services", "/consultancy"],
  ["careers", "Open roles", "/careers"],
];

export const BLOCK_DEFS: Record<Exclude<BlockType, "builtin">, BlockDef> = {
  hero: {
    label: "Banner",
    hint: "A large heading with text, buttons and an optional picture or video behind it.",
    fields: [
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "long" },
      ...buttons(),
      { key: "image", label: "Background picture", kind: "image" },
      { key: "video", label: "Background video", kind: "video", hint: "MP4 or WebM, up to 50 MB. Plays silently on a loop." },
      { key: "align", label: "Text position", kind: "select", options: [["left", "Left"], ["center", "Centre"]] },
    ],
    defaults: { eyebrow: "", title: "A new banner", text: "", align: "left" },
  },
  text: {
    label: "Heading and text",
    hint: "A heading with paragraphs. Leave a blank line between paragraphs.",
    fields: [
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "body", label: "Text", kind: "long", hint: "A blank line starts a new paragraph. Start a line with - for a bullet." },
      { key: "align", label: "Alignment", kind: "select", options: [["left", "Left"], ["center", "Centre"]] },
      { key: "width", label: "Width", kind: "select", options: [["narrow", "Narrow, easy to read"], ["wide", "Wide"]] },
    ],
    defaults: { title: "A heading", body: "Write your text here.", align: "left", width: "narrow" },
  },
  image: {
    label: "Picture",
    hint: "One picture, with an optional caption.",
    fields: [
      { key: "image", label: "Picture", kind: "image" },
      { key: "alt", label: "Describe the picture", kind: "text", hint: "Read aloud for people who cannot see it." },
      { key: "caption", label: "Caption", kind: "text" },
      { key: "width", label: "Width", kind: "select", options: [["full", "Full page"], ["wide", "Wide"], ["narrow", "Narrow"]] },
    ],
    defaults: { image: "", alt: "", caption: "", width: "wide" },
  },
  video: {
    label: "Video",
    hint: "Upload a short video, or link a YouTube or Vimeo one.",
    fields: [
      { key: "video", label: "Upload a video", kind: "video", hint: "MP4 or WebM, up to 50 MB." },
      { key: "embed", label: "Or a YouTube / Vimeo link", kind: "text", hint: "Used when no video is uploaded." },
      { key: "poster", label: "Cover picture", kind: "image" },
      { key: "caption", label: "Caption", kind: "text" },
    ],
    defaults: { video: "", embed: "", poster: "", caption: "" },
  },
  imageText: {
    label: "Picture and text",
    hint: "A picture beside a heading, text and a button. Several in a row alternate sides.",
    fields: [
      { key: "image", label: "Picture", kind: "image" },
      { key: "alt", label: "Describe the picture", kind: "text" },
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "body", label: "Text", kind: "long" },
      { key: "buttonLabel", label: "Button label", kind: "text" },
      { key: "buttonHref", label: "Button link", kind: "link", hint: LINK },
      { key: "side", label: "Picture side", kind: "select", options: [["auto", "Alternate automatically"], ["right", "Right"], ["left", "Left"]] },
    ],
    defaults: { image: "", alt: "", eyebrow: "", title: "A heading", body: "", buttonLabel: "", buttonHref: "", side: "auto" },
  },
  cards: {
    label: "Cards",
    hint: "A grid of cards, each with a picture, heading, text and link.",
    fields: [
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "description", label: "Intro text", kind: "long" },
      { key: "columns", label: "Cards per row", kind: "select", options: [["2", "2"], ["3", "3"], ["4", "4"]] },
      {
        key: "items", label: "Cards", kind: "list", itemLabel: "card", max: 12,
        itemFields: [
          { key: "image", label: "Picture", kind: "image" },
          { key: "title", label: "Heading", kind: "text" },
          { key: "body", label: "Text", kind: "long" },
          { key: "href", label: "Link", kind: "link", hint: LINK },
          { key: "linkLabel", label: "Link label", kind: "text" },
        ],
      },
    ],
    defaults: { title: "", description: "", columns: "3", items: [{ image: "", title: "First card", body: "", href: "", linkLabel: "" }] },
  },
  stats: {
    label: "Numbers",
    hint: "Big numbers with a label under each.",
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "items", label: "Numbers", kind: "list", itemLabel: "number", max: 8, itemFields: [{ key: "value", label: "Number", kind: "text", hint: "For example 2016, 10+ or S$30." }, { key: "label", label: "Label", kind: "text" }] },
    ],
    defaults: { title: "", items: [{ value: "10+", label: "Years of experience" }] },
  },
  faq: {
    label: "Questions and answers",
    hint: "Questions that open to show their answers.",
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "items", label: "Questions", kind: "list", itemLabel: "question", max: 20, itemFields: [{ key: "q", label: "Question", kind: "text" }, { key: "a", label: "Answer", kind: "long" }] },
    ],
    defaults: { title: "Common questions", items: [{ q: "A question?", a: "Its answer." }] },
  },
  gallery: {
    label: "Photo gallery",
    hint: "A grid of pictures.",
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "columns", label: "Pictures per row", kind: "select", options: [["2", "2"], ["3", "3"], ["4", "4"]] },
      { key: "images", label: "Pictures", kind: "list", itemLabel: "picture", max: 24, itemFields: [{ key: "image", label: "Picture", kind: "image" }, { key: "alt", label: "Describe the picture", kind: "text" }] },
    ],
    defaults: { title: "", columns: "3", images: [{ image: "", alt: "" }] },
  },
  cta: {
    label: "Call to action",
    hint: "A bold band that invites people to do one thing.",
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "long" },
      ...buttons(),
    ],
    defaults: { title: "Ready to start?", text: "", primaryLabel: "Get in touch", primaryHref: "/contact", secondaryLabel: "", secondaryHref: "" },
  },
  carousel: {
    label: "Carousel",
    hint: "A sliding row of cards taken from your own content: events, blog, newsletter, trainings and more. It hides itself if there is nothing to show yet.",
    fields: [
      { key: "source", label: "What should it show?", kind: "select", options: CAROUSEL_SOURCES.map(([v, l]) => [v, l] as [string, string]) },
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "description", label: "Intro text", kind: "long" },
      { key: "count", label: "How many to show", kind: "number", min: 2, max: 20 },
      { key: "viewAllLabel", label: "\"See all\" label", kind: "text", hint: "Leave blank to hide the link." },
      { key: "viewAllHref", label: "\"See all\" link", kind: "link", hint: "Blank uses the page for what the carousel shows." },
    ],
    defaults: { source: "events", eyebrow: "", title: "Upcoming events", description: "", count: 8, viewAllLabel: "See all", viewAllHref: "" },
  },
  spacer: {
    label: "Space",
    hint: "Empty space between blocks.",
    fields: [{ key: "size", label: "Size", kind: "select", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] }],
    defaults: { size: "medium" },
  },
};

export const BUILTIN_LABEL = "This page's own content";

let counter = 0;
export function newBlock(type: BlockType): Block {
  counter += 1;
  const def = type === "builtin" ? null : BLOCK_DEFS[type];
  return { id: `b${Date.now().toString(36)}${counter}`, type, visible: true, props: def ? structuredClone(def.defaults) : {} };
}

export const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
export const list = <T = Record<string, unknown>>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** Paragraphs from a text box: blank lines split them, and lines starting with "- " become a bullet list. */
export function paragraphs(text: string): ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const lines = p.split("\n").map((l) => l.trim());
      return lines.every((l) => l.startsWith("- ")) ? { kind: "ul" as const, items: lines.map((l) => l.slice(2)) } : { kind: "p" as const, text: lines.join(" ") };
    });
}

/** A YouTube or Vimeo link as an address that can be put in an iframe, or null when it is neither. */
export function embedUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (host === "youtube.com") {
      const id = u.searchParams.get("v") ?? (u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : null);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") return `https://player.vimeo.com/video/${u.pathname.split("/").filter(Boolean)[0]}`;
    if (host === "player.vimeo.com") return raw;
  } catch {
    /* not an address */
  }
  return null;
}
