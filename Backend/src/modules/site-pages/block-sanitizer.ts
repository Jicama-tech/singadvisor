import { BadRequestException } from '@nestjs/common';
import { BLOCK_TYPES, type BlockType, type PageBlock } from './entities/site-page.entity';

/**
 * Blocks hold plain text and addresses only: no HTML is ever stored, so nothing a block holds can run as script.
 * Strings are length-limited; fields that hold a link, a picture or a video are checked by their name:
 *   href / *Href       -> a path on this site, https://, mailto: or tel:
 *   image / video / poster / src -> an upload, a shipped image, or https://
 *   embed              -> a YouTube or Vimeo address
 */
const MAX_BLOCKS = 250;
const MAX_TEXT = 6000;
const MAX_ITEMS = 40;
const MAX_DEPTH = 3;

const okLink = (v: string) => v === '' || /^#[A-Za-z0-9_-]{1,40}$/.test(v) || (v.startsWith('/') && !v.startsWith('//')) || /^https:\/\/\S+$/.test(v) || /^(mailto|tel):[^\s]+$/.test(v);
const okMedia = (v: string) => v === '' || v.startsWith('/uploads/') || v.startsWith('/Images/') || /^https:\/\/\S+$/.test(v);
const okEmbed = (v: string) => v === '' || /^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com|vimeo\.com)\//.test(v);

const isLinkKey = (k: string) => k === 'href' || k.endsWith('Href');
const isMediaKey = (k: string) => ['image', 'image2', 'video', 'poster', 'src'].includes(k) || k.endsWith('Image');

function clean(value: unknown, key: string, depth: number): unknown {
  if (depth > MAX_DEPTH) throw new BadRequestException('A block is nested too deeply.');
  if (typeof value === 'string') {
    const v = value.trim();
    if (v.length > MAX_TEXT) throw new BadRequestException(`"${key}" is too long.`);
    if (key === 'anchor' && !/^[A-Za-z0-9_-]{0,40}$/.test(v)) throw new BadRequestException('A section name can use letters, numbers, dashes and underscores only.');
    if (isLinkKey(key) && !okLink(v)) throw new BadRequestException('A link must be a page on this site (starting with /), a #section on the page, an https:// address, mailto: or tel:.');
    if (isMediaKey(key) && !okMedia(v)) throw new BadRequestException('A picture or video must be an upload or an https:// address.');
    if (key === 'embed' && !okEmbed(v)) throw new BadRequestException('A video link must be a YouTube or Vimeo address.');
    return v;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    if (value.length > MAX_ITEMS) throw new BadRequestException(`"${key}" has too many items.`);
    return value.map((x) => clean(x, key, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!/^[A-Za-z][A-Za-z0-9]{0,30}$/.test(k)) continue; // odd key names are dropped
      out[k] = clean(v, k, depth + 1);
    }
    return out;
  }
  return '';
}

export function sanitizeBlocks(input: unknown): PageBlock[] {
  if (!Array.isArray(input)) throw new BadRequestException('Blocks must be a list.');
  if (input.length > MAX_BLOCKS) throw new BadRequestException(`A page can hold at most ${MAX_BLOCKS} blocks.`);
  const ids = new Set<string>();
  return input.map((b, i) => {
    const raw = (b ?? {}) as Record<string, unknown>;
    const type = raw.type as BlockType;
    if (!(BLOCK_TYPES as readonly string[]).includes(type)) throw new BadRequestException(`Block ${i + 1} has an unknown type.`);
    let id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(raw.id) ? raw.id : `b${i + 1}`;
    while (ids.has(id)) id = `${id}x`;
    ids.add(id);
    return { id, type, visible: raw.visible !== false, props: clean(raw.props ?? {}, 'props', 0) as Record<string, unknown> };
  });
}

/** The "wording as shipped -> new wording" pairs (and the same for pictures) made by editing on the page itself. */
export function sanitizePairs(input: unknown, kind: 'text' | 'image') {
  if (!Array.isArray(input)) throw new BadRequestException('Changes must be a list.');
  if (input.length > 600) throw new BadRequestException('Too many changes on one page.');
  const seen = new Set<string>();
  const out: { from: string; to: string }[] = [];
  for (const raw of input) {
    const r = (raw ?? {}) as Record<string, unknown>;
    if (typeof r.from !== 'string' || typeof r.to !== 'string') continue;
    const from = r.from.trim().slice(0, 1500);
    const to = r.to.trim();
    if (!from || seen.has(from)) continue;
    if (to.length > MAX_TEXT) throw new BadRequestException('A line is too long.');
    if (kind === 'image' && !okMedia(to)) throw new BadRequestException('A picture must be an upload or an https:// address.');
    if (kind === 'text' && to === from) continue;
    seen.add(from);
    out.push({ from, to });
  }
  return out;
}

export function sanitizeHeader(input: unknown) {
  const h = (input ?? {}) as Record<string, unknown>;
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  return { eyebrow: s(h.eyebrow, 60), title: s(h.title, 160), description: s(h.description, 600) };
}
