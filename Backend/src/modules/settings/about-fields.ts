/**
 * The editable copy on the public About page, keyed by field.
 *
 * Kept as a whitelist rather than a typed class: the page has ~25 independent
 * text slots and every one is "a string, blank means the page's own wording".
 * Unknown keys are dropped on write, so the stored object can never grow
 * fields nothing renders.
 *
 * The team section is not here — it is derived from the facilitators on
 * published trainings, and is edited where those are.
 */
export const ABOUT_FIELD_KEYS = [
  'metaDescription',
  'heroEyebrow',
  'heroTitle',
  'heroDescription',
  'storyEyebrow',
  'storyTitle',
  /** Paragraphs separated by a blank line. */
  'story',
  'missionLabel',
  'missionTitle',
  'missionBody',
  'visionLabel',
  'visionTitle',
  'visionBody',
  'principlesEyebrow',
  'principlesTitle',
  'principlesDescription',
  'principle1Title',
  'principle1Body',
  'principle2Title',
  'principle2Body',
  'principle3Title',
  'principle3Body',
  'principle4Title',
  'principle4Body',
  'teamEyebrow',
  'teamTitle',
  'team1Name',
  'team1Role',
  'team1Bio',
  'team1Photo',
  'team2Name',
  'team2Role',
  'team2Bio',
  'team2Photo',
  'team3Name',
  'team3Role',
  'team3Bio',
  'team3Photo',
  'team4Name',
  'team4Role',
  'team4Bio',
  'team4Photo',
  'team5Name',
  'team5Role',
  'team5Bio',
  'team5Photo',
  'team6Name',
  'team6Role',
  'team6Bio',
  'team6Photo',
  'ctaTitle',
  'ctaBody',
  /** Photos: an uploaded path (or blank = the page's own photo). */
  'storyImage1',
  'storyImage2',
  'missionImage',
  'visionImage',
] as const;

/**
 * Extra details for each of the six team slots, the same as an instructor's profile in OBIES: qualifications (one per line),
 * a public email and links. Kept as flat keys like the rest so one save still merges key by key.
 */
export const TEAM_SLOT_NUMBERS = [1, 2, 3, 4, 5, 6] as const;
export const TEAM_EXTRA_FIELDS = ['Qualifications', 'Email', 'Website', 'Linkedin', 'Twitter', 'Instagram', 'Youtube', 'Facebook'] as const;
export type TeamExtraKey = `team${(typeof TEAM_SLOT_NUMBERS)[number]}${(typeof TEAM_EXTRA_FIELDS)[number]}`;
const TEAM_EXTRA_KEYS = TEAM_SLOT_NUMBERS.flatMap((n) => TEAM_EXTRA_FIELDS.map((f) => `team${n}${f}` as TeamExtraKey));
const ALL_KEYS: readonly string[] = [...ABOUT_FIELD_KEYS, ...TEAM_EXTRA_KEYS];

export type AboutFieldKey = (typeof ABOUT_FIELD_KEYS)[number] | TeamExtraKey;
export type AboutContent = Partial<Record<AboutFieldKey, string>>;

/** Generous for the story, but stops a pasted book. */
export const ABOUT_FIELD_MAX = 6000;

/**
 * Reduce arbitrary input to a clean AboutContent: known keys, strings only,
 * trimmed, length-capped. Anything else is ignored rather than rejected, so a
 * form from a slightly older or newer frontend still saves.
 */
export function sanitizeAbout(input: unknown): AboutContent {
  const out: AboutContent = {};
  if (!input || typeof input !== 'object') return out;
  const src = input as Record<string, unknown>;
  for (const key of ALL_KEYS as readonly AboutFieldKey[]) {
    const v = src[key];
    if (typeof v !== 'string') continue;
    out[key] = cleanValue(key, v);
  }
  return out;
}

const LINK_FIELDS = ['Website', 'Linkedin', 'Twitter', 'Instagram', 'Youtube', 'Facebook'];

/** Links must be http(s) addresses and the email must look like one; anything else is stored blank, never as something clickable. */
function cleanValue(key: string, raw: string): string {
  const v = raw.trim();
  const field = /^team[1-6](.+)$/.exec(key)?.[1];
  if (field === 'Qualifications') return v.split('\n').map((l) => l.trim()).filter(Boolean).join('\n').slice(0, 1000);
  if (field === 'Email') return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v) && v.length <= 200 ? v : '';
  if (field && LINK_FIELDS.includes(field)) {
    if (!v) return '';
    try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.') ? u.toString().slice(0, 300) : ''; } catch { return ''; }
  }
  return v.slice(0, ABOUT_FIELD_MAX);
}
