import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type HomeConfigDocument = HydratedDocument<HomeConfig>;

/** Homepage extras an admin edits without a deploy: the hero slideshow, the
 * daily tips and Mr Venkat's consultation hours. One document, `key: "singleton"`. */
@Schema({ collection: 'home-config', timestamps: true })
export class HomeConfig {
  @Prop({ type: String, required: true, unique: true, default: 'singleton' })
  key!: string;

  /** Hero slideshow photos. Empty => the site falls back to event photos. */
  @Prop({ type: [{ _id: false, src: String, caption: String }], default: [] })
  slides!: { src: string; caption: string }[];

  /** Empty => the site's built-in tips. */
  @Prop({ type: [String], default: [] })
  tips!: string[];

  /**
   * Edits to the homepage's "Everything in one place" rows, one per row key. A blank field means
   * the site's own wording for that row; `show: false` hides the row.
   */
  @Prop({
    type: [{ _id: false, key: String, show: { type: Boolean, default: true }, eyebrow: String, title: String, body: String, points: [String], cta: String, href: String, image: String, alt: String }],
    default: [],
  })
  offerings!: { key: string; show: boolean; eyebrow: string; title: string; body: string; points: string[]; cta: string; href: string; image: string; alt: string }[];

  /** The floating chat assistant. Off until an admin switches it on. */
  @Prop({ type: Boolean, default: false })
  chatEnabled!: boolean;
}

export const HomeConfigSchema = SchemaFactory.createForClass(HomeConfig);
