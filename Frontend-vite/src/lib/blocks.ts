/**
 * The page builder's blocks: what each kind is called, what an admin can fill in, and what a fresh one starts with.
 * The admin form is generated from `fields`, and the public renderer (components/blocks) reads the same prop names.
 * Block content is plain text and addresses only (the server rejects anything else).
 */
export type BlockType =
  | "builtin" | "hero" | "text" | "image" | "video" | "imageText" | "cards" | "stats" | "faq" | "gallery" | "cta" | "carousel" | "spacer"
  | "table" | "bars" | "steps" | "contact" | "anchorNav" | "team";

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
      { key: "style", label: "Look", kind: "select", options: [["", "Heading and paragraphs"], ["section", "Big section heading (the text is its intro)"], ["sub", "Smaller heading with small text"], ["small", "Small text only"], ["note", "Fine print / source note"]] },
    ],
    defaults: { title: "A heading", body: "Write your text here.", align: "left", width: "narrow", style: "" },
  },
  image: {
    label: "Picture",
    hint: "One picture, with an optional caption.",
    fields: [
      { key: "image", label: "Picture", kind: "image" },
      { key: "alt", label: "Describe the picture", kind: "text", hint: "Read aloud for people who cannot see it." },
      { key: "caption", label: "Caption", kind: "text" },
      { key: "width", label: "Width", kind: "select", options: [["full", "Full page"], ["wide", "Wide"], ["narrow", "Narrow"]] },
      { key: "ratio", label: "Shape", kind: "select", options: [["auto", "The picture's own shape"], ["16/9", "Wide (16:9)"], ["7/3", "Wide (7:3)"], ["16/7", "Wider (16:7)"], ["21/9", "Cinema (21:9)"], ["4/1", "Thin banner (4:1)"]] },
    ],
    defaults: { image: "", alt: "", caption: "", width: "wide", ratio: "auto" },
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
      { key: "image2", label: "Second picture (optional)", kind: "image", hint: "Shown beside the first, a little lower." },
      { key: "alt", label: "Describe the picture", kind: "text" },
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "body", label: "Text", kind: "long", hint: "A blank line starts a new paragraph. Start a line with - for a bullet. **word** makes it bold." },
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
      { key: "columns", label: "Cards per row", kind: "select", options: [["1", "1 (full width)"], ["2", "2"], ["3", "3"], ["4", "4"]] },
      { key: "size", label: "Card size", kind: "select", options: [["", "Compact"], ["large", "Large (bigger text and pictures)"]] },
      {
        key: "items", label: "Cards", kind: "list", itemLabel: "card", max: 24,
        itemFields: [
          { key: "image", label: "Picture", kind: "image" },
          { key: "kicker", label: "Small label above the heading", kind: "text" },
          { key: "title", label: "Heading", kind: "text" },
          { key: "body", label: "Text", kind: "long", hint: "A blank line starts a new paragraph. Start a line with - for a bullet. **word** makes it bold." },
          { key: "footer", label: "Line at the bottom", kind: "long" },
          { key: "href", label: "Link", kind: "link", hint: LINK },
          { key: "linkLabel", label: "Link label", kind: "text" },
        ],
      },
    ],
    defaults: { title: "", description: "", columns: "3", size: "", items: [{ image: "", title: "First card", body: "", href: "", linkLabel: "" }] },
  },
  stats: {
    label: "Numbers",
    hint: "Big numbers with a label under each.",
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "align", label: "Alignment", kind: "select", options: [["center", "Centre"], ["left", "Left"]] },
      { key: "columns", label: "Numbers per row", kind: "select", options: [["", "Automatic"], ["2", "2"], ["3", "3"], ["4", "4"]] },
      { key: "items", label: "Numbers", kind: "list", itemLabel: "number", max: 12, itemFields: [{ key: "value", label: "Number", kind: "text", hint: "For example 2016, 10+ or S$30." }, { key: "label", label: "Label", kind: "text" }] },
    ],
    defaults: { title: "", align: "center", columns: "", items: [{ value: "10+", label: "Years of experience" }] },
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
      { key: "look", label: "Colour", kind: "select", options: [["accent", "Green"], ["dark", "Dark"]] },
    ],
    defaults: { look: "accent", title: "Ready to start?", text: "", primaryLabel: "Get in touch", primaryHref: "/contact", secondaryLabel: "", secondaryHref: "" },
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
      { key: "autoplay", label: "Moves by itself", kind: "select", options: [["on", "Yes: slides from right to left on its own"], ["off", "No: visitors use the arrows"]], hint: "It pauses while someone points at it or touches it, and stays still for visitors who have asked their device for less motion." },
    ],
    defaults: { source: "events", eyebrow: "", title: "Upcoming events", description: "", count: 8, viewAllLabel: "See all", viewAllHref: "", autoplay: "on" },
  },
  table: {
    label: "Table",
    hint: "Rows and columns of text.",
    fields: [
      { key: "title", label: "Caption above the table", kind: "text" },
      { key: "head", label: "Column headings", kind: "text", hint: "Separate the columns with a | sign, like: Plan | Cost | Best for" },
      { key: "rows", label: "Rows", kind: "long", hint: "One row per line. Separate the columns with a | sign, in the same order as the headings." },
    ],
    defaults: { title: "", head: "First | Second", rows: "One | Two" },
  },
  bars: {
    label: "Bar chart",
    hint: "Horizontal bars compared against each other.",
    fields: [
      { key: "title", label: "Chart title", kind: "text" },
      { key: "max", label: "Full bar equals", kind: "number", hint: "The number that fills a whole bar. Leave empty to use the biggest value." },
      { key: "items", label: "Bars", kind: "list", itemLabel: "bar", max: 12, itemFields: [{ key: "label", label: "Label", kind: "text" }, { key: "value", label: "Value (a number)", kind: "number" }, { key: "text", label: "Shown beside the bar", kind: "text", hint: "For example 49.7% or S$950." }] },
    ],
    defaults: { title: "", max: "", items: [{ label: "First", value: 50, text: "50%" }] },
  },
  steps: {
    label: "Numbered steps",
    hint: "Steps in order: Step 01, Step 02 and so on.",
    fields: [
      { key: "items", label: "Steps", kind: "list", itemLabel: "step", max: 8, itemFields: [{ key: "title", label: "Heading", kind: "text" }, { key: "body", label: "Text", kind: "long" }] },
    ],
    defaults: { items: [{ title: "First step", body: "" }] },
  },
  contact: {
    label: "Contact card",
    hint: "A person's photo, name, role, short bio and how to reach them.",
    fields: [
      { key: "image", label: "Picture", kind: "image" },
      { key: "alt", label: "Describe the picture", kind: "text" },
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "name", label: "Name", kind: "text" },
      { key: "role", label: "Role", kind: "text" },
      { key: "bio", label: "Short bio", kind: "long" },
      { key: "email", label: "Email", kind: "text" },
      { key: "phone", label: "Phone", kind: "text" },
      { key: "address", label: "Address", kind: "text" },
      { key: "buttonLabel", label: "Button label", kind: "text" },
      { key: "buttonHref", label: "Button link", kind: "link", hint: LINK },
    ],
    defaults: { image: "", alt: "", eyebrow: "Talk to us", name: "Name", role: "", bio: "", email: "", phone: "", address: "", buttonLabel: "", buttonHref: "" },
  },
  anchorNav: {
    label: "Jump-to bar",
    hint: "A row of links that stays at the top of the screen and scrolls to sections of this page. Give each section a name in its Layout box, then link to it as #name.",
    fields: [
      { key: "items", label: "Links", kind: "list", itemLabel: "link", max: 12, itemFields: [{ key: "label", label: "Label", kind: "text" }, { key: "href", label: "Link", kind: "link", hint: "Like #protection (a section's name on this page)." }] },
    ],
    defaults: { items: [{ label: "First section", href: "#first" }] },
  },
  team: {
    label: "Team",
    hint: "The people from Settings → About (or the facilitators on your trainings). Their details are changed there.",
    fields: [
      { key: "eyebrow", label: "Small heading", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
    ],
    defaults: { eyebrow: "Our team", title: "The people behind the work" },
  },
  spacer: {
    label: "Space",
    hint: "Empty space between blocks.",
    fields: [{ key: "size", label: "Size", kind: "select", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] }],
    defaults: { size: "medium" },
  },
};

export const BUILTIN_LABEL = "This page's own content";

/** Settings every block shares: a name to link to, a background, and the space above and below. */
export const LAYOUT_FIELDS: Field[] = [
  { key: "anchor", label: "Section name (for links like #name)", kind: "text", hint: "Letters, numbers and dashes. Leave empty if nothing links here." },
  { key: "tone", label: "Background", kind: "select", options: [["", "Plain"], ["sunken", "Tinted"]] },
  { key: "above", label: "Space above", kind: "select", options: [["", "Normal"], ["section", "Large (start of a section)"], ["group", "Medium"], ["tight", "Small"]] },
  { key: "below", label: "Space below", kind: "select", options: [["", "Normal"], ["section", "Large (end of a section)"], ["tight", "Small"]] },
];

let counter = 0;
/** Short inline formatting: **word** is bold. Returns text and bold pieces in order. */
export function bold(text: string): { t: string; b: boolean }[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p) => (p.startsWith("**") && p.endsWith("**") ? { t: p.slice(2, -2), b: true } : { t: p, b: false }));
}

export function newBlock(type: BlockType): Block {
  counter += 1;
  const def = type === "builtin" ? null : BLOCK_DEFS[type];
  return { id: `b${Date.now().toString(36)}${counter}`, type, visible: true, props: def ? structuredClone(def.defaults) : {} };
}

export const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
export const list = <T = Record<string, unknown>>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** Paragraphs from a text box: blank lines split them, and runs of lines starting with "- " become a bullet list. */
export function paragraphs(text: string): ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] {
  const out: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    let para: string[] = [];
    let bullets: string[] = [];
    const flushP = () => { if (para.length) out.push({ kind: "p", text: para.join(" ") }); para = []; };
    const flushU = () => { if (bullets.length) out.push({ kind: "ul", items: bullets }); bullets = []; };
    for (const raw of chunk.split("\n")) {
      const l = raw.trim();
      if (!l) continue;
      if (l.startsWith("- ")) { flushP(); bullets.push(l.slice(2)); } else { flushU(); para.push(l); }
    }
    flushP(); flushU();
  }
  return out;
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
