import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Membership, MembershipDocument } from './entities/membership.entity';
import { Admission, AdmissionDocument } from './admissions/entities/admission.entity';
import { MembershipPlan, MembershipPlanDocument } from './entities/membership-plan.entity';

/**
 * Keeps OBIES (the training store) in step with memberships. Students are managed and pay here; OBIES only serves the courses, and it
 * opens them for exactly the people this site says are live members: a membership becoming active grants the OBIES plan on the member's
 * email until the membership's end date, and anything else (expired, cancelled, back to pending) closes it.
 *
 * Built as "desired state vs. last synced state" rather than fire-and-forget events: every change just asks sync() to make OBIES match,
 * a failed call is remembered on the row (`failed`) and the retry sweep calls the very same method again, so an OBIES outage or restart
 * loses nothing. Only active where OBIES_API_URL and OBIES_ACCESS_KEY are set; otherwise it does nothing.
 */
/** What a programme is sold for in OBIES: the price, how long it stays open, and the OBIES plan that opens its courses. */
export type ProgrammeFee = { planId: string; priceCents: number; currency: string; lifetime: boolean; validity: string; durationDays: number };

@Injectable()
export class ObiesAccessService {
  private readonly logger = new Logger(ObiesAccessService.name);

  constructor(
    @InjectModel(Membership.name) private readonly model: Model<MembershipDocument>,
    @InjectModel(Admission.name) private readonly admissions: Model<AdmissionDocument>,
    @InjectModel(MembershipPlan.name) private readonly plans: Model<MembershipPlanDocument>,
    private readonly config: ConfigService,
  ) {}

  private get base(): string | null { return (this.config.get<string>('OBIES_API_URL') || '').replace(/\/+$/, '') || null; }
  private get key(): string | null { return this.config.get<string>('OBIES_ACCESS_KEY') || null; }
  get enabled(): boolean { return !!(this.base && this.key); }

  /** An applicant's courses open only once the application is approved (enrolled); a membership bought without needing one is not held up. */
  private async admitted(m: Pick<Membership, 'email' | 'needsApplication' | 'planId'>): Promise<boolean> {
    if (!m.needsApplication) return true;
    const pid = await this.programmeOf(m);
    return !!(await this.admissions.exists({ email: m.email.toLowerCase(), stage: 'enrolled', ...(pid ? { trackIds: pid } : {}) }).exec());
  }

  /** The programme this membership is the fee for (null for a general plan). */
  private async programmeOf(m: Pick<Membership, 'planId'>): Promise<string | null> {
    const plan = m.planId ? await this.plans.findById(m.planId).select('obiesProgrammeId').lean().exec().catch(() => null) : null;
    return plan?.obiesProgrammeId ?? null;
  }

  /** The application this membership belongs to: one that covers its programme, else the latest one that was not declined. */
  private async admissionFor(m: Pick<Membership, 'email' | 'planId'>) {
    const docs = await this.admissions.find({ email: m.email.toLowerCase(), stage: { $ne: 'declined' } }).sort({ createdAt: -1 }).lean().exec();
    const pid = await this.programmeOf(m);
    return (pid && docs.find((d) => d.trackIds?.includes(pid))) || docs[0] || null;
  }

  /** Should this membership be open in OBIES right now? */
  private wantsAccess(m: Pick<Membership, 'status' | 'endDate' | 'obiesPlanId'>): boolean {
    return !!m.obiesPlanId && m.status === 'active' && !!m.endDate && new Date(m.endDate).getTime() > Date.now();
  }

  private async call(method: 'GET' | 'PUT' | 'POST', path: string, body?: unknown): Promise<any> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 10_000);
    try {
      const res = await fetch(`${this.base}${path}`, {
        method, signal: ctl.signal,
        headers: { 'x-api-key': this.key!, ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let json: any = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
      if (!res.ok) throw new Error(`OBIES answered ${res.status}${json?.message ? `: ${Array.isArray(json.message) ? json.message.join(', ') : json.message}` : ''}`);
      return json;
    } finally { clearTimeout(timer); }
  }

  /** Is this sign-in note from OBIES genuine? Returns who just signed in there (so the application form needs no second sign-in). */
  async verifyHandoff(token: string): Promise<{ email: string; name: string } | null> {
    if (!this.enabled) return null;
    try { return await this.call('POST', '/membership-access/handoff/verify', { token }); } catch { return null; }
  }

  /** The OBIES programmes (tracks) an applicant can choose between. */
  async listProgrammes(): Promise<{ id: string; name: string; /** the classes it is open to (keys); none = everyone */ openTo?: string[]; courses?: { id: string; title: string; tests?: { id: string; title: string; kind: string; draft?: boolean }[] }[]; fee?: ProgrammeFee | null }[]> {
    if (!this.enabled) return [];
    return this.call('GET', '/membership-access/programmes');
  }

  /** What a plan would cost with this coupon, decided by OBIES (where the coupons are made). Never throws: `error` says why a code is not usable. */
  async checkCoupon(code: string, plan: { obiesPlanId?: string | null; priceCents: number; currency: string }): Promise<{ valid: boolean; code: string; discount: number; amount: number; error: string | null }> {
    const none = (error: string) => ({ valid: false, code: code.trim().toUpperCase(), discount: 0, amount: plan.priceCents, error });
    if (!this.enabled) return none('Coupons are not available right now.');
    try {
      const r = await this.call('POST', '/membership-access/coupons/check', { code, ...(plan.obiesPlanId ? { planId: plan.obiesPlanId } : {}), amount: plan.priceCents, currency: plan.currency });
      return { valid: !!r.valid, code: r.code, discount: Number(r.discount) || 0, amount: Number(r.amount), error: r.valid ? null : r.error || 'This coupon code is not valid' };
    } catch (err) {
      this.logger.warn(`OBIES coupon check failed: ${(err as Error)?.message}`);
      return none('We could not check the coupon just now. Please try again in a moment.');
    }
  }

  /** The membership went live: count the coupon's use in OBIES (once per membership, so a retry is harmless). Returns whether OBIES took it. */
  async redeemCoupon(code: string, ref: string): Promise<boolean> {
    if (!this.enabled) return false;
    try { await this.call('POST', '/membership-access/coupons/redeem', { code, ref }); return true; }
    catch (err) { this.logger.warn(`OBIES coupon redeem failed for ${ref}: ${(err as Error)?.message}`); return false; }
  }

  /** The tracks this person was accepted into (so only those courses open), if they applied here. */
  private async tracksFor(m: Pick<Membership, 'email' | 'planId'>): Promise<string[]> {
    const a = await this.admissionFor(m);
    return a?.trackIds?.length ? a.trackIds : [];
  }

  /** The courses staff chose to make exam-optional for this person (only known for people who applied here; undefined = leave as it is). */
  private async exemptFor(m: Pick<Membership, 'email' | 'planId'>): Promise<string[] | undefined> {
    const a = await this.admissionFor(m);
    return a ? a.examExemptCourseIds ?? [] : undefined;
  }

  /** The single tests/assignments staff made optional for this person (undefined = leave as it is). */
  private async optionalTestsFor(m: Pick<Membership, 'email' | 'planId'>): Promise<string[] | undefined> {
    const a = await this.admissionFor(m);
    return a ? a.optionalTestIds ?? [] : undefined;
  }

  /**
   * Everything this person holds open right now: this membership plus their other live, admitted ones. OBIES keeps ONE programme list per student and
   * replaces it on every grant, so each grant has to carry the programmes of all their live memberships, or buying a second programme would close the first.
   */
  private async liveSet(m: MembershipDocument): Promise<MembershipDocument[]> {
    const others = await this.model.find({ email: m.email, _id: { $ne: m._id }, obiesPlanId: { $ne: null }, status: 'active', endDate: { $gt: new Date() } }).exec();
    const live: MembershipDocument[] = [m];
    for (const o of others) if (this.wantsAccess(o) && (await this.admitted(o))) live.push(o);
    return live;
  }

  /** The OBIES plans (and the courses each includes), for the plan form's dropdown. */
  async listPlans(): Promise<{ id: string; name: string; active: boolean; courses: { id: string; title: string }[] }[]> {
    if (!this.enabled) return [];
    return this.call('GET', '/membership-access/plans');
  }

  /**
   * Make OBIES match this membership. Safe to call any number of times; never throws (the membership itself must not fail because OBIES
   * is down). Does nothing for memberships that never had an OBIES plan.
   */
  async sync(m: MembershipDocument): Promise<void> {
    if (!this.enabled || !m.obiesPlanId) return;
    const want = this.wantsAccess(m) && (await this.admitted(m));
    // already in the right state: nothing to say (a granted one still gets re-sent below if the end date moved, which only a new activation does)
    if (!want && m.obiesSyncState !== 'granted' && m.obiesSyncState !== 'failed') return;
    try {
      if (want) {
        const live = await this.liveSet(m);
        const uniq = (xs: string[]) => [...new Set(xs)];
        const programmeIds = uniq((await Promise.all(live.map((x) => this.tracksFor(x)))).flat());
        const ex = await Promise.all(live.map((x) => this.exemptFor(x)));
        const exempt = ex.every((x) => x === undefined) ? undefined : uniq(ex.flatMap((x) => x ?? []));
        const ot = await Promise.all(live.map((x) => this.optionalTestsFor(x)));
        const optionalTests = ot.every((x) => x === undefined) ? undefined : uniq(ot.flatMap((x) => x ?? []));
        await this.call('PUT', '/membership-access/access', { ...(programmeIds.length ? { programmeIds } : {}), ...(exempt ? { examExemptCourseIds: exempt } : {}), ...(optionalTests ? { optionalTestIds: optionalTests } : {}), email: m.email, name: m.name, ...(m.phone ? { phone: m.phone } : {}), planId: m.obiesPlanId, endsAt: new Date(m.endDate!).toISOString(), ref: `singadvisor:${m._id}` });
        await this.model.updateOne({ _id: m._id }, { obiesSyncState: 'granted', obiesSyncAt: new Date(), obiesSyncError: null }).exec();
      } else {
        await this.call('POST', '/membership-access/access/revoke', { email: m.email, planId: m.obiesPlanId });
        await this.model.updateOne({ _id: m._id }, { obiesSyncState: 'revoked', obiesSyncAt: new Date(), obiesSyncError: null }).exec();
        // one that is still live carries on: send its list again so the closed programme drops out of the student's programmes
        const still = await this.model.findOne({ email: m.email, _id: { $ne: m._id }, obiesPlanId: { $ne: null }, status: 'active', endDate: { $gt: new Date() } }).exec();
        if (still && this.wantsAccess(still) && (await this.admitted(still))) await this.sync(still);
      }
    } catch (err: unknown) {
      const message = ((err as Error)?.message || 'unknown error').slice(0, 300);
      this.logger.warn(`OBIES sync failed for ${m.email}: ${message}`);
      await this.model.updateOne({ _id: m._id }, { obiesSyncState: 'failed', obiesSyncAt: new Date(), obiesSyncError: message }).exec().catch(() => undefined);
    }
  }

  /**
   * A student who already holds several live memberships may have lost all but one programme in OBIES (every grant used to replace their list). Send each such
   * person's combined list once at start-up. Safe to repeat: it only re-sends what is already true.
   */
  async onModuleInit() {
    if (!this.enabled) return;
    setTimeout(() => {
      void (async () => {
        try {
          const rows = await this.model.aggregate([
            { $match: { obiesPlanId: { $ne: null }, status: 'active', endDate: { $gt: new Date() } } },
            { $group: { _id: '$email', ids: { $push: '$_id' }, n: { $sum: 1 } } },
            { $match: { n: { $gt: 1 } } },
          ]).exec();
          for (const r of rows) { const m = await this.model.findById(r.ids[0]).exec(); if (m) await this.sync(m); }
          if (rows.length) this.logger.log(`OBIES: re-sent the combined programmes of ${rows.length} student(s) holding several memberships`);
        } catch (err) { this.logger.warn(`Could not re-send combined programmes: ${(err as Error)?.message}`); }
      })();
    }, 15_000);
  }

  /** Retry sweep: everything that should be open but is not, or should be closed but is still open (including memberships that just lapsed). */
  async reconcile(): Promise<number> {
    if (!this.enabled) return 0;
    const now = new Date();
    const rows = await this.model.find({
      obiesPlanId: { $ne: null },
      $or: [
        { status: 'active', endDate: { $gt: now }, obiesSyncState: { $in: ['none', 'failed', 'revoked'] }, needsApplication: { $ne: true } }, // should be open
        { status: 'active', endDate: { $gt: now }, obiesSyncState: 'failed' }, // a failed call is retried either way
        { obiesSyncState: { $in: ['granted', 'failed'] }, $or: [{ status: { $ne: 'active' } }, { endDate: { $lte: now } }] }, // should be closed
      ],
    }).limit(200).exec();
    for (const m of rows) await this.sync(m);
    return rows.length;
  }
}
