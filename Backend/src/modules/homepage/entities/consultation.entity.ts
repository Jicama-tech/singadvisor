import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ConsultationDocument = HydratedDocument<Consultation>;

export const CONSULTATION_STATUSES = ['pending', 'confirmed', 'cancelled'] as const;

/** A requested consultation slot with Mr Venkat. */
@Schema({ collection: 'consultations', timestamps: true })
export class Consultation {
  /** YYYY-MM-DD, Singapore calendar day. */
  @Prop({ type: String, required: true })
  date!: string;

  /** Start hour 0-23, Singapore time. */
  @Prop({ type: Number, required: true })
  hour!: number;

  @Prop({ type: String, required: true })
  name!: string;

  @Prop({ type: String, required: true })
  email!: string;

  @Prop({ type: String, default: null })
  phone!: string | null;

  @Prop({ type: String, default: '' })
  topic!: string;

  @Prop({ type: String, enum: CONSULTATION_STATUSES, default: 'pending' })
  status!: (typeof CONSULTATION_STATUSES)[number];

  createdAt?: Date;
}

export const ConsultationSchema = SchemaFactory.createForClass(Consultation);
// One live booking per slot — the database, not a read-then-write check, is
// what stops two visitors taking the same time. Cancelled ones free the slot.
ConsultationSchema.index(
  { date: 1, hour: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } } },
);
