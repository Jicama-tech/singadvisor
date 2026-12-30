import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AdmissionDocument = HydratedDocument<Admission>;

/** review (staff look at it) -> interview (a meeting) -> ready (pay for a membership) -> enrolled (membership active). Or declined. */
export const ADMISSION_STAGES = ['review', 'interview', 'ready', 'enrolled', 'declined'] as const;
export type AdmissionStage = (typeof ADMISSION_STAGES)[number];

@Schema({ _id: false })
export class AdmissionEvent {
  @Prop({ type: String, required: true }) action!: string;
  @Prop({ type: Date, required: true }) at!: Date;
  @Prop({ type: String, default: null }) by!: string | null;
  @Prop({ type: String, default: null }) note!: string | null;
}
const AdmissionEventSchema = SchemaFactory.createForClass(AdmissionEvent);

/** One application to join the programme, made on this site and kept here for good. */
@Schema({ timestamps: true, collection: 'admissions' })
export class Admission {
  @Prop({ type: String, required: true, lowercase: true, trim: true, unique: true, index: true })
  email!: string;

  /** set when the address came out of a verified Google sign-in */
  @Prop({ type: String, default: null })
  googleSub!: string | null;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, trim: true })
  phone!: string;

  /** the optional details (date of birth, school, parent...) exactly as typed */
  @Prop({ type: Object, default: {} })
  details!: Record<string, string>;

  /** the OBIES programmes (tracks) they applied for; they decide which courses open */
  @Prop({ type: [String], default: [] })
  trackIds!: string[];

  @Prop({ type: [String], default: [] })
  trackNames!: string[];

  /** OBIES course ids whose exams are optional for this student (chosen by staff when they confirm the application) */
  @Prop({ type: [String], default: [] })
  examExemptCourseIds!: string[];

  /** OBIES test / assignment ids that are optional for this student (staff untick "mandatory" for them when they confirm the application) */
  @Prop({ type: [String], default: [] })
  optionalTestIds!: string[];

  @Prop({ type: Object, default: {} })
  answers!: Record<string, string>;

  @Prop({ type: String, enum: ADMISSION_STAGES, default: 'review', index: true })
  stage!: AdmissionStage;

  @Prop({ type: Date, default: null })
  submittedAt!: Date | null;

  @Prop({ type: Object, default: null })
  interview!: { at: Date; durationMin: number; link: string | null; note: string | null } | null;

  @Prop({ type: String, default: null })
  declineReason!: string | null;

  @Prop({ type: [AdmissionEventSchema], default: [] })
  history!: AdmissionEvent[];
}

export const AdmissionSchema = SchemaFactory.createForClass(Admission);
