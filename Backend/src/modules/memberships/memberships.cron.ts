import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MembershipsService } from './memberships.service';
import { ObiesAccessService } from './obies-access.service';

@Injectable()
export class MembershipsCron {
  private readonly logger = new Logger(MembershipsCron.name);

  constructor(private readonly memberships: MembershipsService, private readonly obies: ObiesAccessService) {}

  /**
   * Nightly: active memberships past their end date become `expired`, and the
   * perks they granted come off with them.
   *
   * Idempotent — a re-run matches nothing once the sweep has been done, and
   * each row's own write is conditional on it still being active, so a manual
   * cancellation landing mid-sweep is not overwritten.
   *
   * This is housekeeping, not enforcement. Nothing depends on it having run:
   * MembershipsService.isActiveMember checks `endDate` itself, so a membership
   * that lapsed at 3am stops opening members-only content immediately rather
   * than at 2am the following night. What the sweep buys is an admin list
   * that says `expired` when it should, and the perk revocation with it.
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async expireSweep() {
    try {
      const expired = await this.memberships.expireDue();
      if (expired > 0) this.logger.log(`Expired ${expired} membership(s)`);
      const reminded = await this.memberships.remindEndingSoon();
      if (reminded > 0) this.logger.log(`Reminded ${reminded} member(s) their membership ends soon`);
    } catch (err: unknown) {
      this.logger.warn(`Membership expiry sweep failed: ${(err as Error)?.message}`);
    }
  }

  /** Every 10 minutes: bring OBIES back in line for anything that failed to sync (it was down) or lapsed since. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async obiesReconcile() {
    try {
      const n = await this.obies.reconcile();
      if (n > 0) this.logger.log(`Re-checked ${n} membership(s) against OBIES`);
    } catch (err: unknown) {
      this.logger.warn(`OBIES reconcile failed: ${(err as Error)?.message}`);
    }
  }
}
