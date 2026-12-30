import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type QrLinkDocument = HydratedDocument<QrLink>;

/**
 * A "dynamic" QR code: the picture encodes a short address of ours (`/qr/go/<code>`), and that address sends the scanner on to `url`.
 * Because the printed picture never contains the destination itself, the destination can be changed later (or the code switched off)
 * without reprinting anything, and every scan is counted.
 */
@Schema({ collection: 'qr_links', timestamps: true })
export class QrLink {
  /** A name for the admin's list ("Careers poster", "Event flyer"). */
  @Prop({ type: String, default: '', trim: true, maxlength: 120 })
  label!: string;

  /** The short random code that is printed in the QR. Never reused, never changed. */
  @Prop({ type: String, required: true, unique: true, index: true })
  code!: string;

  /** Where a scan goes: always an http(s) address. */
  @Prop({ type: String, required: true, maxlength: 2000 })
  url!: string;

  /** A switched-off code sends scanners to the home page instead of the destination. */
  @Prop({ type: Boolean, default: true })
  active!: boolean;

  @Prop({ type: Number, default: 0 })
  scans!: number;

  @Prop({ type: Date, default: null })
  lastScanAt!: Date | null;

  @Prop({ type: String, default: '' })
  createdBy!: string;

  @Prop({ type: Date })
  createdAt?: Date;

  @Prop({ type: Date })
  updatedAt?: Date;
}

export const QrLinkSchema = SchemaFactory.createForClass(QrLink);
