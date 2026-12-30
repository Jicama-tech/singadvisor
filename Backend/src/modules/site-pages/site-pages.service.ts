import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BUILTIN_PAGE_SLUGS, SitePage, SitePageDocument } from './entities/site-page.entity';
import { sanitizeBlocks, sanitizeHeader, sanitizePairs } from './block-sanitizer';

/** Slugs a custom page cannot take: they would shadow a real route or a built-in page. */
const RESERVED = new Set<string>([...BUILTIN_PAGE_SLUGS, 'admin', 'api', 'p', 'contact', 'membership', 'apply', 'trainings', 'uploads', 'learn']);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LABELS: Record<string, string> = { home: 'Home', events: 'Events', consultancy: 'Consultancy', careers: 'Careers', blog: 'Blog', newsletter: 'Newsletter', about: 'About', life: 'Life', contact: 'Contact', membership: 'Membership', apply: 'Apply' };

@Injectable()
export class SitePagesService {
  constructor(@InjectModel(SitePage.name) private readonly model: Model<SitePageDocument>) {}

  private isBuiltin(slug: string) {
    return (BUILTIN_PAGE_SLUGS as readonly string[]).includes(slug);
  }

  /** What a visitor gets: visible blocks only. A page nobody has edited is an empty list (the page as it ships). */
  async getPublic(slug: string) {
    const doc = await this.model.findOne({ slug }).lean().exec();
    if (!doc) {
      if (this.isBuiltin(slug)) return { slug, title: LABELS[slug], custom: false, header: { eyebrow: '', title: '', description: '' }, blocks: [], texts: [], images: [] };
      throw new NotFoundException();
    }
    return { slug: doc.slug, title: doc.title, custom: doc.custom, header: doc.header, blocks: (doc.blocks ?? []).filter((b) => b.visible !== false), texts: doc.texts ?? [], images: doc.images ?? [] };
  }

  /** Admin: every page, built-in ones first, with how many blocks each has. */
  async list() {
    const docs = await this.model.find().lean().exec();
    const by = new Map(docs.map((d) => [d.slug, d]));
    const builtin = BUILTIN_PAGE_SLUGS.map((s) => ({ slug: s, title: LABELS[s], custom: false, blocks: by.get(s)?.blocks?.length ?? 0 }));
    const custom = docs.filter((d) => d.custom).sort((a, b) => a.title.localeCompare(b.title)).map((d) => ({ slug: d.slug, title: d.title, custom: true, blocks: d.blocks?.length ?? 0 }));
    return [...builtin, ...custom];
  }

  /** Admin: the page with hidden blocks too. */
  async getAdmin(slug: string) {
    const doc = await this.model.findOne({ slug }).lean().exec();
    if (!doc) {
      if (this.isBuiltin(slug)) return { slug, title: LABELS[slug], custom: false, header: { eyebrow: '', title: '', description: '' }, blocks: [], texts: [], images: [] };
      throw new NotFoundException();
    }
    return { slug: doc.slug, title: doc.title, custom: doc.custom, header: doc.header, blocks: doc.blocks ?? [], texts: doc.texts ?? [], images: doc.images ?? [] };
  }

  async save(slug: string, body: { title?: string; header?: unknown; blocks?: unknown; texts?: unknown; images?: unknown }) {
    const existing = await this.model.findOne({ slug }).exec();
    if (!existing && !this.isBuiltin(slug)) throw new NotFoundException();
    const set: Record<string, unknown> = {};
    if (body.blocks !== undefined) set.blocks = sanitizeBlocks(body.blocks);
    if (body.texts !== undefined) set.texts = sanitizePairs(body.texts, 'text');
    if (body.images !== undefined) set.images = sanitizePairs(body.images, 'image');
    if (body.header !== undefined) set.header = sanitizeHeader(body.header);
    if (body.title !== undefined && (existing?.custom ?? false)) set.title = String(body.title).trim().slice(0, 120);
    // Fields written above must not also be in $setOnInsert (Mongo rejects the same path in both).
    const onInsert: Record<string, unknown> = { slug, custom: false };
    if (!('title' in set)) onInsert.title = LABELS[slug] ?? '';
    await this.model.updateOne({ slug }, { $set: set, $setOnInsert: onInsert }, { upsert: true }).exec();
    return this.getAdmin(slug);
  }

  async createCustom(slug: string, title: string) {
    if (!SLUG.test(slug) || slug.length < 2 || slug.length > 40) throw new BadRequestException('The address can use lowercase letters, numbers and dashes (2 to 40 characters).');
    if (RESERVED.has(slug)) throw new BadRequestException('That address is already used by the site. Choose another.');
    if (!title.trim()) throw new BadRequestException('Give the page a name.');
    try {
      await this.model.create({ slug, title: title.trim().slice(0, 120), custom: true, blocks: [] });
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new ConflictException('A page with that address already exists.');
      throw err;
    }
    return this.getAdmin(slug);
  }

  async removeCustom(slug: string) {
    const res = await this.model.deleteOne({ slug, custom: true }).exec();
    if (!res.deletedCount) throw new NotFoundException();
    return { ok: true };
  }
}
