import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { googleClientId, verifyGoogleCredential } from '../../../common/utils/google-identity';
import { brandedEmail, emailButton, p, strong, detail } from '../../../common/email-layout';
import { MailService } from '../../mail/mail.service';
import { CrmService } from '../../crm/crm.service';
import { ObiesAccessService } from '../obies-access.service';
import { Membership, MembershipDocument } from '../entities/membership.entity';
import { MembershipPlan, MembershipPlanDocument } from '../entities/membership-plan.entity';
import { Admission, AdmissionDocument, AdmissionStage } from './entities/admission.entity';
import { ApplyDto, DeclineDto, MineDto, ScheduleInterviewDto } from './dto/admissions.dto';

const STAGE_LABEL: Record<AdmissionStage, string> = {
  review: 'Waiting for review', interview: 'Interview', ready: 'Approved: pay for your membership', enrolled: 'Enrolled', declined: 'Not accepted',
};
/** How OBIES names the classes a programme can be limited to, and what the Class dropdown calls them. */
const CLASS_BY_KEY: Record<string, string> = { primary: 'Primary (below 6th)', secondary: 'Secondary (up to 10th)', 'junior-college': 'Junior College', graduate: 'Graduate' };
const classesOf = (t: { openTo?: string[] }): string[] => (t.openTo ?? []).map((k) => CLASS_BY_KEY[k]).filter(Boolean);

/** The levels offered in the Apply form's Class dropdown. */
const CLASS_LEVELS: { name: string; minAge: number; parent: boolean }[] = [
  { name: 'Primary (below 6th)', minAge: 9, parent: true },
  { name: 'Secondary (up to 10th)', minAge: 12, parent: true },
  { name: 'Junior College', minAge: 16, parent: false },
  { name: 'Graduate', minAge: 18, parent: false },
];
const DETAIL_KEYS = ['dob', 'grade', 'school', 'city', 'country', 'parentName', 'parentEmail', 'parentPhone', 'parentRelation'];

function esc(v: string): string { return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const siteUrl = () => (process.env.SITE_URL || 'https://singadvisor.com').replace(/\/+$/, '');

/**
 * The application to join the programme: form, review, interview, then a membership to pay for. It lives here (not in OBIES) so every
 * student, meeting and payment is managed from this site; OBIES only opens the courses of the tracks they were accepted into.
 */
@Injectable()
export class AdmissionsService implements OnModuleInit {
  private readonly logger = new Logger(AdmissionsService.name);

  constructor(
    @InjectModel(Admission.name) private readonly model: Model<AdmissionDocument>,
    @InjectModel(Membership.name) private readonly memberships: Model<MembershipDocument>,
    @InjectModel(MembershipPlan.name) private readonly plans: Model<MembershipPlanDocument>,
    private readonly config: ConfigService,
    private readonly mail: MailService,
    private readonly crm: CrmService,
    private readonly obies: ObiesAccessService,
  ) {}

  /** A person can apply for several programmes, one application each, so the old one-application-per-email index has to go. Safe to run on every start. */
  async onModuleInit() {
    try {
      const old = (await this.model.collection.indexes()).find((i) => i.name === 'email_1' && i.unique);
      if (!old) return;
      await this.model.collection.dropIndex('email_1');
      await this.model.collection.createIndex({ email: 1 });
      this.logger.log('Applications: one-per-email index replaced by a plain email index');
    } catch (err) { this.logger.warn(`Could not check the applications index: ${(err as Error)?.message}`); }
  }

  /** The active membership that pays for these tracks: the one whose plan is a fee for one of them, or a general plan (no programme). */
  private async paidFor(email: string, trackIds: string[]): Promise<MembershipDocument | null> {
    const ms = await this.memberships.find({ email, status: 'active', endDate: { $gt: new Date() } }).sort({ createdAt: -1 }).exec();
    if (!ms.length) return null;
    const plans = new Map((await this.plans.find({ _id: { $in: ms.map((m) => m.planId) } }).exec()).map((x) => [String(x._id), x]));
    return ms.find((m) => { const pid = plans.get(String(m.planId))?.obiesProgrammeId; return !pid || trackIds.includes(pid); }) ?? null;
  }

  /** Who is asking: from a verified Google token where Google sign-in is configured, else the typed address (same rule as memberships). */
  private async identify(dto: { credential?: string; handoff?: string; email?: string; name?: string }): Promise<{ googleSub: string | null; email: string; name: string }> {
    // someone who just signed in with Google at OBIES arrives with a signed note from there: no second sign-in
    if (dto.handoff) {
      const who = await this.obies.verifyHandoff(dto.handoff);
      if (!who) throw new BadRequestException('Your sign-in has expired. Please sign in again.');
      return { googleSub: null, email: who.email.toLowerCase(), name: (dto.name ?? '').trim() || who.name };
    }
    const clientId = googleClientId(this.config);
    if (!clientId) {
      if (!dto.email) throw new BadRequestException('Please enter your email address.');
      return { googleSub: null, email: dto.email.toLowerCase(), name: dto.name ?? '' };
    }
    if (!dto.credential) throw new BadRequestException('Please sign in with Google first.');
    const id = await verifyGoogleCredential(clientId, dto.credential, { requireVerifiedEmail: true });
    return { googleSub: id.sub, email: id.email.toLowerCase(), name: (dto.name ?? '').trim() || id.name };
  }

  /** The tracks on offer (from OBIES). */
  tracks() { return this.obies.listProgrammes().then((r) => r.map((t) => ({ id: t.id, name: t.name, classes: classesOf(t) }))).catch(() => []); }

  async apply(dto: ApplyDto) {
    if (!dto.consentPdpa) throw new BadRequestException('Please tick the PDPA notice to apply.');
    const who = await this.identify(dto);
    const tracks = await this.obies.listProgrammes().catch(() => [] as { id: string; name: string; openTo?: string[] }[]);
    const byId = new Map(tracks.map((t) => [t.id, t.name]));
    const trackIds = [...new Set(dto.trackIds)].filter((id) => byId.has(id));
    if (!trackIds.length) throw new BadRequestException('Please choose at least one track.');
    const details: Record<string, string> = {};
    for (const k of DETAIL_KEYS) { const v = String(dto.details?.[k] ?? '').trim().slice(0, 200); if (v) details[k] = v; }
    for (const [k, label] of [['school', 'school or institution'], ['city', 'city'], ['country', 'country']] as const) {
      if (!details[k]) throw new BadRequestException(`Please enter your ${label}.`);
    }
    // date of birth and class are required; under 16, a parent or guardian too
    const dob = details.dob ?? '';
    const born = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? new Date(`${dob}T00:00:00Z`) : null;
    if (!born || Number.isNaN(born.getTime()) || born.getTime() > Date.now()) throw new BadRequestException('Please enter your date of birth.');
    const level = CLASS_LEVELS.find((c) => c.name === details.grade);
    if (!level) throw new BadRequestException('Please choose your class: Primary, Secondary, Junior College or Graduate.');
    const now = new Date();
    let age = now.getUTCFullYear() - born.getUTCFullYear();
    if (now.getUTCMonth() < born.getUTCMonth() || (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate())) age--;
    if (age < level.minAge) throw new BadRequestException(`${level.name} is open from age ${level.minAge}. Please choose another level.`);
    // a programme open only to some classes turns the others away
    for (const id of trackIds) {
      const t = tracks.find((x) => x.id === id)!;
      const allowed = classesOf(t);
      if (allowed.length && !allowed.includes(level.name)) throw new BadRequestException(`"${t.name}" is not for you. It is open to ${allowed.join(', ')} only, and you chose ${level.name}.`);
    }
    // a parent or guardian is needed under 16, and for Primary and Secondary students whatever their age
    if (age < 16 || level.parent) {
      const missing = (['parentName', 'parentEmail', 'parentPhone', 'parentRelation'] as const).filter((k) => !details[k]);
      if (missing.length) throw new BadRequestException('Please fill in all your parent or guardian details: name, email, phone and relationship (required under 16, and for Primary and Secondary students).');
      if (!/^\S+@\S+\.\S+$/.test(details.parentEmail)) throw new BadRequestException('Please enter a valid parent or guardian email.');
      if (details.parentPhone.replace(/\D/g, '').length < 7) throw new BadRequestException('Please enter a valid parent or guardian phone number.');
    }
    const hours = Number(dto.hoursPerDay);
    if (!(hours >= 0.5 && hours <= 24)) throw new BadRequestException('Please enter how many hours per day you can give to the course (between 0.5 and 24).');
    const answers = {
      why: dto.why.trim(), hoursPerDay: String(hours), restrictions: (dto.restrictions ?? '').trim(), prior: dto.prior ?? '', priorDetails: (dto.priorDetails ?? '').trim(),
      consentPdpa: 'yes', couponOptIn: dto.couponOptIn ? 'yes' : 'no',
    };
    const fields = { googleSub: who.googleSub, name: dto.name.trim(), phone: dto.phone.trim(), details, trackIds, trackNames: trackIds.map((id) => byId.get(id)!), answers };

    // one application per programme: a new programme is a new application, the same programme again is refused unless the last one was declined
    const overlapping = (await this.model.find({ email: who.email }).exec()).filter((x) => x.trackIds.some((id) => trackIds.includes(id)));
    if (overlapping.some((x) => x.stage !== 'declined')) throw new ConflictException('You have already applied for this programme. Check the status of your application instead.');
    const existing = overlapping[0] ?? null;
    let doc: AdmissionDocument;
    if (existing) { // a declined applicant may apply again
      Object.assign(existing, fields, { stage: 'review', submittedAt: new Date(), interview: null, declineReason: null });
      existing.history.push({ action: 'applied again', at: new Date(), by: 'applicant', note: null });
      doc = await existing.save();
    } else {
      doc = await this.model.create({ email: who.email, ...fields, stage: 'review', submittedAt: new Date(), history: [{ action: 'applied', at: new Date(), by: 'applicant', note: null }] });
    }
    this.crm.upsertContact({ email: who.email, name: fields.name, phone: fields.phone, source: { type: 'application', refId: String(doc._id), label: 'Programme application' } } as any).catch(() => undefined);
    // the team hears about every new application too
    const staff = process.env.ADMISSIONS_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
    if (staff) {
      void this.mail.sendBestEffort({ to: staff, subject: `New application: ${doc.name}`, html: brandedEmail({ preheading: 'New application', preview: `New application from ${doc.name}`, body: [
        p(`A new programme application was just sent.`), detail('Name:', esc(doc.name)), detail('Email:', esc(doc.email)), detail('Phone:', esc(doc.phone)), detail('Track:', esc(doc.trackNames.join(', '))),
        emailButton('Review it', `${siteUrl()}/admin/crm?view=applications`)].join('') }) }).catch(() => false);
    }
    void this.send(doc, 'Your application is in', 'We have your application',
      [p(`Hi ${esc(doc.name)},`), p(`Thank you for applying. Our team will review your application and write to you about the next step, which is a short interview.`),
       detail('Track:', esc(doc.trackNames.join(', ')))]);
    return this.view(doc);
  }

  /** An applicant whose application is ready for payment: who they are and what they gave us. Anyone else is refused. */
  async readyApplicant(dto: { credential?: string; handoff?: string; email?: string; programmeId?: string }) {
    const who = await this.identify(dto);
    const ready = await this.model.find({ email: who.email, stage: 'ready' }).sort({ updatedAt: -1 }).exec();
    const doc = dto.programmeId ? ready.find((x) => x.trackIds.includes(dto.programmeId!)) : ready[0];
    if (!doc) throw new ForbiddenException('Your application is not ready for payment yet.');
    return { email: who.email, googleSub: who.googleSub, name: doc.name || who.name, phone: doc.phone, trackIds: doc.trackIds ?? [] };
  }

  async mine(dto: MineDto) {
    const who = await this.identify(dto);
    const docs = await this.model.find({ email: who.email }).sort({ createdAt: -1 }).exec();
    // the one asked about (a programme), else the one waiting for payment, else the latest
    const doc = dto.programmeId ? docs.find((x) => x.trackIds.includes(dto.programmeId!)) : docs.find((x) => x.stage === 'ready') ?? docs[0];
    // what they gave us before, so a new application starts filled in (consents are not carried over: they tick them again)
    const last = docs[0];
    const { consentInterview: _ci, consentPdpa: _cp, couponOptIn: _co, ...answers } = (last?.answers ?? {}) as Record<string, string>;
    return {
      who: { email: who.email, name: who.name }, application: doc ? this.view(doc) : null,
      applications: docs.map((x) => ({ trackIds: x.trackIds, trackNames: x.trackNames, stage: x.stage, stageLabel: STAGE_LABEL[x.stage] })),
      profile: last ? { name: last.name, phone: last.phone, details: last.details ?? {}, answers } : null,
    };
  }

  /** What the applicant sees about their own application. */
  private view(a: AdmissionDocument) {
    return {
      stage: a.stage, stageLabel: STAGE_LABEL[a.stage], submittedAt: a.submittedAt, trackNames: a.trackNames, trackIds: a.trackIds,
      interview: a.interview, declineReason: a.stage === 'declined' ? a.declineReason : null,
    };
  }

  // ── Staff ───────────────────────────────────────────────

  async list(stage?: string) {
    const rows = await this.model.find(stage && stage !== 'all' ? { stage } : {}).sort({ updatedAt: -1 }).limit(300).exec();
    const counts: Record<string, number> = {};
    for (const s of Object.keys(STAGE_LABEL)) counts[s] = await this.model.countDocuments({ stage: s }).exec();
    // the membership each applicant has taken (awaiting payment, or already active), so staff can confirm the payment from here
    const mems = await this.memberships.find({ email: { $in: rows.map((a) => a.email) }, status: { $in: ['pending', 'active'] } }).sort({ createdAt: -1 }).exec();
    const planOf = new Map((await this.plans.find({ _id: { $in: mems.map((x) => x.planId) } }).exec()).map((x) => [String(x._id), x]));
    // a person with several applications has a fee per programme: show each application the membership that pays for it
    const membershipOf = (a: AdmissionDocument) => mems.find((mm) => { if (mm.email !== a.email) return false; const pid = planOf.get(String(mm.planId))?.obiesProgrammeId; return !pid || a.trackIds.includes(pid); });
    // the courses of each track, so staff can make some exams optional
    const progs = await this.obies.listProgrammes().catch(() => [] as Awaited<ReturnType<ObiesAccessService['listProgrammes']>>);
    const trackCourses: Record<string, { id: string; title: string; tests?: { id: string; title: string; kind: string; draft?: boolean }[] }[]> = {};
    for (const t of progs) trackCourses[t.id] = t.courses ?? [];
    return {
      counts,
      trackCourses,
      items: rows.map((a) => ({
        id: String(a._id), trackIds: a.trackIds, examExemptCourseIds: a.examExemptCourseIds ?? [], optionalTestIds: a.optionalTestIds ?? [], name: a.name, email: a.email, phone: a.phone, stage: a.stage, stageLabel: STAGE_LABEL[a.stage], submittedAt: a.submittedAt,
        trackNames: a.trackNames, details: a.details, answers: a.answers, interview: a.interview, declineReason: a.declineReason, history: a.history,
        membership: ((mm) => (mm ? { id: String(mm._id), planName: mm.planName, amountCents: mm.amountCents, currency: mm.currency, status: mm.status, paymentStatus: mm.paymentStatus, paymentRef: mm.paymentRef } : null))(membershipOf(a)),
      })),
    };
  }

  private async get(id: string): Promise<AdmissionDocument> {
    const a = await this.model.findById(id).exec().catch(() => null);
    if (!a) throw new NotFoundException('Application not found');
    return a;
  }

  private async move(a: AdmissionDocument, from: AdmissionStage[], to: AdmissionStage, action: string, by: string, note: string | null = null) {
    if (!from.includes(a.stage)) throw new ConflictException(`This application is at "${STAGE_LABEL[a.stage]}", so that step cannot be done now.`);
    a.stage = to;
    a.history.push({ action, at: new Date(), by, note });
    return a.save();
  }

  async approve(id: string, by: string, exempt?: string[], optionalTests?: string[]) {
    if (exempt || optionalTests) await this.setExemptions(id, exempt ?? (await this.get(id)).examExemptCourseIds ?? [], by, optionalTests);
    const a = await this.move(await this.get(id), ['review'], 'interview', 'approved', by);
    void this.send(a, 'Your application was approved', 'Next: your interview',
      [p(`Hi ${esc(a.name)},`), p(`Good news: your application was approved. We will email you the date and time of your short interview shortly.`)]);
    return a;
  }

  async schedule(id: string, dto: ScheduleInterviewDto, by: string) {
    const a = await this.get(id);
    if (a.stage !== 'interview') throw new ConflictException('A meeting can be set once the application is approved.');
    const at = new Date(dto.at);
    if (at.getTime() < Date.now() - 60_000) throw new BadRequestException('Pick a time in the future.');
    const again = !!a.interview;
    a.interview = { at, durationMin: dto.durationMin, link: dto.link?.trim() || null, note: dto.note?.trim() || null };
    a.history.push({ action: again ? 'interview rescheduled' : 'interview scheduled', at: new Date(), by, note: null });
    await a.save();
    const when = at.toLocaleString('en-SG', { timeZone: 'Asia/Singapore', dateStyle: 'full', timeStyle: 'short' }) + ' (Singapore time)';
    void this.send(a, again ? 'Your interview was rescheduled' : 'Your interview is booked', 'Your interview',
      [p(`Hi ${esc(a.name)},`), p(`Your interview is ${again ? 'now ' : ''}set.`), detail('When:', esc(when)), detail('Length:', `${a.interview.durationMin} minutes`),
       a.interview.link ? detail('Join:', `<a href="${esc(a.interview.link)}">${esc(a.interview.link)}</a>`) : '', a.interview.note ? p(esc(a.interview.note)) : '']);
    return a;
  }

  async ready(id: string, by: string, exempt?: string[], optionalTests?: string[]) {
    if (exempt || optionalTests) await this.setExemptions(id, exempt ?? (await this.get(id)).examExemptCourseIds ?? [], by, optionalTests);
    const cur = await this.get(id);
    // the interview is optional: staff can ask for payment straight from review, or from the interview stage without scheduling anything
    const skipped = !cur.interview;
    const a = await this.move(cur, ['review', 'interview'], 'ready', skipped ? 'ready to enrol (interview skipped)' : 'ready to enrol', by);
    // they paid first: approved means they start now, with no second payment
    const paid = await this.paidFor(a.email, a.trackIds);
    if (paid) {
      a.stage = 'enrolled';
      a.history.push({ action: 'enrolled', at: new Date(), by: 'system', note: 'membership already paid' });
      await a.save();
      void this.obies.sync(paid);
      void this.send(a, 'You are in: your courses are open', 'Welcome',
        [p(`Hi ${esc(a.name)},`), p(`Congratulations, ${skipped ? 'your application was approved' : 'you passed'}. Your membership is already paid, so your training courses are open now.`), emailButton('Start learning', `${siteUrl()}/trainings`)]);
      return a;
    }
    void this.send(a, 'You are ready to enrol', 'You are in: pay for your membership',
      [p(`Hi ${esc(a.name)},`), p(`Congratulations, ${skipped ? 'your application was approved' : 'you passed'}. The last step is to pay for your membership, which you can do on the same page you applied on. Your courses open as soon as the payment is confirmed.`),
       emailButton('Pay for your membership', `${siteUrl()}/apply`)]);
    return a;
  }

  /**
   * Make the exams optional for some of the courses of the tracks this person applied for. Courses outside those tracks are dropped. If they are
   * already enrolled, OBIES is told straight away; otherwise it is told when their membership opens.
   */
  async setExemptions(id: string, ids: string[], by: string, optionalTests?: string[]) {
    const a = await this.get(id);
    if (a.stage === 'declined') throw new ConflictException('This application was declined.');
    const progs = await this.obies.listProgrammes().catch(() => [] as Awaited<ReturnType<ObiesAccessService['listProgrammes']>>);
    const allowed = new Set(progs.filter((t) => a.trackIds.includes(t.id)).flatMap((t) => (t.courses ?? []).map((c) => c.id)));
    const next = [...new Set(ids)].filter((x) => allowed.has(x));
    // single tests: only those of the courses of the tracks they applied for (undefined = leave the saved choice as it is)
    const allowedTests = new Set(progs.filter((t) => a.trackIds.includes(t.id)).flatMap((t) => (t.courses ?? []).flatMap((c) => (c.tests ?? []).map((x) => x.id))));
    const nextTests = optionalTests ? [...new Set(optionalTests)].filter((x) => allowedTests.has(x)) : (a.optionalTestIds ?? []);
    const same = (x: string[], y: string[]) => [...x].sort().join() === [...y].sort().join();
    if (same(a.examExemptCourseIds ?? [], next) && same(a.optionalTestIds ?? [], nextTests)) return a;
    a.examExemptCourseIds = next;
    a.optionalTestIds = nextTests;
    const parts = [next.length ? `${next.length} course${next.length === 1 ? '' : 's'} with optional exams` : '', nextTests.length ? `${nextTests.length} optional test${nextTests.length === 1 ? '' : 's'}` : ''].filter(Boolean);
    a.history.push({ action: 'exam choices saved', at: new Date(), by, note: parts.length ? parts.join(', ') : 'all exams and tests required' });
    await a.save();
    if (a.stage === 'enrolled') {
      const m = await this.paidFor(a.email, a.trackIds);
      if (m) void this.obies.sync(m);
    }
    return a;
  }

  async decline(id: string, dto: DeclineDto, by: string) {
    const cur = await this.get(id);
    const a = await this.move(cur, ['review', 'interview', 'ready'], 'declined', 'declined', by, dto.reason ?? null);
    a.declineReason = dto.reason?.trim() || null;
    await a.save();
    void this.send(a, 'About your application', 'Your application',
      [p(`Hi ${esc(a.name)},`), p(`Thank you for your interest. We are not able to offer you a place this time.`), a.declineReason ? p(esc(a.declineReason)) : '']);
    return a;
  }

  /** A membership just became active: if this person applied and was ready, they are now enrolled. */
  async onMembershipActive(email: string, programmeId?: string | null): Promise<void> {
    const ready = await this.model.find({ email: email.toLowerCase(), stage: 'ready' }).sort({ updatedAt: -1 }).exec();
    const a = programmeId ? ready.find((x) => x.trackIds.includes(programmeId)) : ready[0];
    if (!a) return;
    a.stage = 'enrolled';
    a.history.push({ action: 'enrolled', at: new Date(), by: 'system', note: 'membership active' });
    await a.save();
  }

  private send(a: AdmissionDocument, subject: string, preheading: string, body: string[]) {
    return this.mail.sendBestEffort({ to: a.email, subject, html: brandedEmail({ preheading, preview: subject, body: body.join('') }) })
      .catch((err: unknown) => { this.logger.warn(`Application email failed: ${(err as Error)?.message}`); return false; });
  }
}
