import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type SitePageDocument = HydratedDocument<SitePage>;

/** The pages that exist already and can be given extra blocks. Custom pages are made in the admin and live at /p/<slug>. */
export const BUILTIN_PAGE_SLUGS = ['home', 'events', 'consultancy', 'careers', 'blog', 'newsletter', 'about', 'life', 'contact', 'membership', 'apply'] as const;

/** Every kind of block a page can hold. "builtin" stands for the page's own content, so it can be moved among the others. */
export const BLOCK_TYPES = [
  'builtin', 'hero', 'text', 'image', 'video', 'imageText', 'cards', 'stats', 'faq', 'gallery', 'cta', 'carousel', 'spacer',
  'table', 'bars', 'steps', 'contact', 'anchorNav', 'team',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export type PageBlock = { id: string; type: BlockType; visible: boolean; props: Record<string, unknown> };

/**
 * One document per page. `blocks` empty means "the page as it ships". `header` overrides the eyebrow, title and
 * description of the page's top banner (blank = the original wording).
 */
@Schema({ collection: 'site-pages', timestamps: true })
export class SitePage {
  @Prop({ type: String, required: true, unique: true })
  slug!: string;

  @Prop({ type: String, default: '' })
  title!: string;

  /** Made in the admin (served at /p/<slug>), as opposed to one of the built-in pages. */
  @Prop({ type: Boolean, default: false })
  custom!: boolean;

  @Prop({ type: MongooseSchema.Types.Mixed, default: { eyebrow: '', title: '', description: '' } })
  header!: { eyebrow: string; title: string; description: string };

  @Prop({ type: MongooseSchema.Types.Mixed, default: [] })
  blocks!: PageBlock[];

  /** Click-to-edit changes to the words already on a page: each `from` (the wording as shipped) shows as its `to`. */
  @Prop({ type: MongooseSchema.Types.Mixed, default: [] })
  texts!: { from: string; to: string }[];

  /** Same for pictures: the picture as shipped (its address) is shown as another one. */
  @Prop({ type: MongooseSchema.Types.Mixed, default: [] })
  images!: { from: string; to: string }[];
}

export const SitePageSchema = SchemaFactory.createForClass(SitePage);
