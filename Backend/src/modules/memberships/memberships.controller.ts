import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { basename, extname, join } from 'path';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TabsGuard } from '../../common/guards/tabs.guard';
import { Tabs } from '../../common/decorators/tabs.decorator';
import { MembershipsService, PAYMENT_PROOF_DIR } from './memberships.service';
import { MEMBERSHIP_PERKS } from './membership-perks';
import { SaveMembershipPlanDto } from './dto/save-membership-plan.dto';
import { PurchaseMembershipDto, CouponPreviewDto } from './dto/purchase-membership.dto';
import { StartApplicantMembershipDto } from './dto/start-applicant-membership.dto';
import { ClaimMembershipPaymentDto } from './dto/claim-membership-payment.dto';
import { UpdateMembershipStatusDto } from './dto/update-membership-status.dto';
import { ImportObiesSubscribersDto } from './dto/import-obies-subscribers.dto';
import { ObiesAccessService } from './obies-access.service';
import { MemberViewDto } from '../../common/dto/member-view.dto';

/**
 * Route order was checked. Every `:id` route ends in a literal segment that no
 * ObjectId could be mistaken for, and the two literal-first paths (`plans`,
 * `perks`) are matched by Nest before any `:id` pattern that could swallow
 * them because they are declared first. Guarded routes are grouped below the
 * public ones for reading only; Nest matches on the path, not the guard.
 */
const PROOF_MAX_BYTES = 5 * 1024 * 1024;
/** What a payment screenshot can be, by extension: the type it is served back as. */
const PROOF_TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' };
const PROOF_MIME = /^(image\/(jpeg|png|webp)|application\/pdf)$/;

@Controller('memberships')
export class MembershipsController {
  constructor(private readonly service: MembershipsService, private readonly obies: ObiesAccessService) {}

  // ── Public ─────────────────────────────────────────────────────────────

  /** The perk catalogue, so the admin form and the public plan cards render
   * the same labels this module enforces rather than their own copy. */
  @Get('perks')
  perks() {
    return MEMBERSHIP_PERKS;
  }

  /** Public — the plans on sale. Nothing here is guarded: anyone can buy. */
  @Get('plans')
  publicPlans() {
    return this.service.listPublishedPlans();
  }

  /** Public — buy one. The identity comes from the verified Google token in
   * the body, never from an address typed into it (see the service). */
  @Post('plans/:planId/purchase')
  purchase(@Param('planId') planId: string, @Body() dto: PurchaseMembershipDto) {
    return this.service.purchase(planId, dto);
  }

  /** Public — what a plan costs with a coupon code, before the buyer commits. Never trusted at purchase: that asks OBIES again. */
  @Post('plans/:planId/coupon')
  couponPreview(@Param('planId') planId: string, @Body() dto: CouponPreviewDto) {
    return this.service.previewCoupon(planId, dto.code);
  }

  /** Public — what an accepted applicant can pay for: the fee of the programme they applied for (or the general plans when it has none). */
  @Post('apply-options')
  @HttpCode(200)
  applicantPlans(@Body() dto: StartApplicantMembershipDto) {
    return this.service.applicantPlans(dto);
  }

  /** Public — an accepted applicant starts paying from the Apply page (the plan is picked for them when there is only one). */
  @Post('apply-start')
  startForApplicant(@Body() dto: StartApplicantMembershipDto) {
    return this.service.startForApplicant(dto);
  }

  /**
   * Public — "what do I hold?", answered only for the account that has just
   * proved it owns the address.
   *
   * MemberViewDto rather than an inline body type: the global ValidationPipe
   * runs with `whitelist: true` and validates against decorated class
   * properties only, so an undecorated shape is not validated at all — the
   * credential arrives as whatever was posted. It is the same DTO the content
   * gate uses, and for the same reason.
   */
  @Post('me')
  me(@Body() dto: MemberViewDto) {
    return this.service.myMembership(dto.credential);
  }

  /** Public — a coupon typed on the payment screen: the unpaid membership is re-priced (or made free) and the screen fetches the QR again. */
  @Post(':id/coupon')
  couponOnMembership(@Param('id') id: string, @Body() dto: CouponPreviewDto) {
    return this.service.applyCouponToMembership(id, dto.code);
  }

  /** Public — the QR for the amount this membership was bought at, for a buyer
   * who has no session, exactly as the enrolment flow's own paynow-qr. */
  @Get(':id/paynow-qr')
  paynowQr(@Param('id') id: string) {
    return this.service.paynowQr(id);
  }

  /** Public — the "I have paid" click. Records the claim and nothing else.
   * May carry a screenshot of the transfer (multipart field `proof`); a plain
   * JSON body without one works exactly as before. */
  @Post(':id/payment-claimed')
  @UseInterceptors(
    FileInterceptor('proof', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(PAYMENT_PROOF_DIR, { recursive: true });
          cb(null, PAYMENT_PROOF_DIR);
        },
        filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
      }),
      limits: { fileSize: PROOF_MAX_BYTES, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (!PROOF_TYPES[extname(file.originalname).toLowerCase()] || !PROOF_MIME.test(file.mimetype)) {
          cb(new BadRequestException('Please attach a photo or screenshot (JPG, PNG, WebP) or a PDF.'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  claimPayment(@Param('id') id: string, @Body() dto: ClaimMembershipPaymentDto, @UploadedFile() proof?: Express.Multer.File) {
    return this.service.claimPayment(id, dto, proof);
  }

  // ── Admin ──────────────────────────────────────────────────────────────

  @Get('admin/plans')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  adminPlans() {
    return this.service.listPlansForAdmin();
  }

  /** One-off: copy the subscriptions sold in OBIES into memberships here (`dryRun` first to preview). */
  @Post('admin/import-obies')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  importObies(@Body() dto: ImportObiesSubscribersDto) {
    return this.service.importObiesSubscribers(dto);
  }

  /** The OBIES plans a membership plan can unlock (empty when OBIES access is not configured). */
  @Get('admin/obies-plans')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  async obiesPlans() {
    try { return { enabled: this.obies.enabled, plans: await this.obies.listPlans() }; } catch { return { enabled: this.obies.enabled, plans: [], error: 'OBIES could not be reached' }; }
  }

  @Post('admin/plans')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  createPlan(@Body() dto: SaveMembershipPlanDto) {
    return this.service.createPlan(dto);
  }

  @Patch('admin/plans/:id')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  updatePlan(@Param('id') id: string, @Body() dto: SaveMembershipPlanDto) {
    return this.service.updatePlan(id, dto);
  }

  @Patch('admin/plans/:id/archive')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  archivePlan(@Param('id') id: string, @Body() body: { archived?: boolean }) {
    return this.service.setPlanArchived(id, body?.archived !== false);
  }

  /** Admin — the memberships inbox. `?status=` narrows it; omitted means all. */
  @Get()
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  list(@Query('status') status?: string) {
    return this.service.listForAdmin(status);
  }

  /** Admin — the money arrived. The one place a claim becomes a payment, and
   * with it the one place a paid membership starts. */
  @Patch(':id/verify-payment')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  verifyPayment(@Param('id') id: string) {
    return this.service.verifyPayment(id);
  }

  /** Admin — the screenshot the payer sent with "I have paid". Guarded, streamed
   * with the type of the stored file, never cached: it can show a bank balance. */
  @Get(':id/payment-proof')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  async paymentProof(@Param('id') id: string, @Res() res: Response) {
    const file = await this.service.paymentProofFile(id);
    const absolute = file ? join(PAYMENT_PROOF_DIR, basename(file.name)) : null;
    if (!file || !absolute || !existsSync(absolute)) {
      res.status(404).send('Not found');
      return;
    }
    res.set({
      'Content-Type': PROOF_TYPES[extname(absolute).toLowerCase()] ?? 'application/octet-stream',
      'Content-Disposition': `inline; filename="${file.original}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    });
    res.sendFile(absolute);
  }

  /** Admin — send the welcome email again. A POST because it does something,
   * not because it writes: nothing about the membership changes. */
  @Post(':id/resend-welcome')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  resendWelcome(@Param('id') id: string) {
    return this.service.resendWelcome(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, TabsGuard)
  @Tabs('memberships')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateMembershipStatusDto) {
    return this.service.updateStatus(id, dto.status);
  }
}
