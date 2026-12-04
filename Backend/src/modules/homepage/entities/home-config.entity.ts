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

  /** Bookable start hours (0-23) per weekday, index 0 = Monday ... 6 = Sunday.
   * `null` (never saved) means the built-in weekday hours. */
  @Prop({ type: [[Number]], default: undefined })
  weeklyHours?: number[][];

  /** Dates (YYYY-MM-DD) with no consultations. */
  @Prop({ type: [String], default: [] })
  daysOff!: string[];

  @Prop({ type: Number, default: 45 })
  windowDays!: number;

  /** The floating chat assistant. Off until an admin switches it on. */
  @Prop({ type: Boolean, default: false })
  chatEnabled!: boolean;
}

export const HomeConfigSchema = SchemaFactory.createForClass(HomeConfig);
