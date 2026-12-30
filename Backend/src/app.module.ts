import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { LandingModule } from './modules/landing/landing.module';
import { SitePagesModule } from './modules/site-pages/site-pages.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { EventsModule } from './modules/events/events.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { SponsorsModule } from './modules/sponsors/sponsors.module';
// Content domains migrated off the Frontend's Prisma DB (Phase 10a of the
// Vite-SPA migration — a browser app cannot query Prisma directly, so each
// of these now exposes a real HTTP API here instead).
import { TrainingsModule } from './modules/trainings/trainings.module';
import { ConsultancyModule } from './modules/consultancy/consultancy.module';
import { CareersModule } from './modules/careers/careers.module';
import { BlogModule } from './modules/blog/blog.module';
import { NewsletterModule } from './modules/newsletter/newsletter.module';
// Server-rendered Open Graph cards for Blog/Newsletter links — the SPA's own
// <meta> tags are written client-side and social crawlers never run JS.
import { ShareModule } from './modules/share/share.module';
import { QrModule } from './modules/qr/qr.module';
import { RegistrationsModule } from './modules/registrations/registrations.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { WhatsappModule } from './modules/whatsapp/whatsapp.module';
import { HomepageModule } from './modules/homepage/homepage.module';
import { AiModule } from './modules/ai/ai.module';
import { ContactMessagesModule } from './modules/contact-messages/contact-messages.module';
import { SubscribersModule } from './modules/subscribers/subscribers.module';
import { EventshProxyModule } from './modules/eventsh-proxy/eventsh-proxy.module';
import { SettingsModule } from './modules/settings/settings.module';
import { PaynowModule } from './modules/paynow/paynow.module';
import { OperatorsModule } from './modules/operators/operators.module';
import { PlatformSyncModule } from './modules/platform-sync/platform-sync.module';
import { CrmModule } from './modules/crm/crm.module';
import { SpaceBookingsModule } from './modules/space-bookings/space-bookings.module';
import { EventsMirrorModule } from './modules/events-mirror/events-mirror.module';
// Trainings LMS spine (branch LMS): dated intakes of a Training, their
// per-session structure, the named roster and per-session attendance. Runs,
// sessions and the roster have an admin API; attendance is still schema-only
// — see course-runs.module.ts for why the entities landed first.
import { CourseRunsModule } from './modules/course-runs/course-runs.module';
import { EnrolmentsModule } from './modules/enrolments/enrolments.module';
// The Coursera-style curriculum authored under Trainings → Content: modules
// and their polymorphic items (video/reading/quiz/assignment/discussion/
// resource). It hangs off Training, not CourseRun — a run records which
// syllabus it taught (CourseRun.versionLabel), it does not own one.
import { CourseContentModule } from './modules/course-content/course-content.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Registered exactly once, here: the schedule explorer discovers @Cron
    // across every provider in the app, so a second forRoot() in a feature
    // module risks registering the same job twice.
    ScheduleModule.forRoot(),
    MongooseModule.forRoot(
      process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/singadvisor',
      {
        maxPoolSize: 10,
        minPoolSize: 2,
        socketTimeoutMS: 45000,
        serverSelectionTimeoutMS: 5000,
      },
    ),
    AdminModule,
    AuthModule,
    LandingModule,
    SitePagesModule,
    UploadsModule,
    EventsModule,
    TicketsModule,
    SponsorsModule,
    TrainingsModule,
    ConsultancyModule,
    CareersModule,
    BlogModule,
    NewsletterModule,
    ShareModule,
    QrModule,
    RegistrationsModule,
    MembershipsModule,
    WhatsappModule,
    ContactMessagesModule,
    HomepageModule,
    AiModule,
    SubscribersModule,
    EventshProxyModule,
    SettingsModule,
    PaynowModule,
    OperatorsModule,
    PlatformSyncModule,
    CrmModule,
    SpaceBookingsModule,
    CourseRunsModule,
    EnrolmentsModule,
    CourseContentModule,
    // Shadow-copies every eventsh event into this database. Events are
    // owned by eventsh (see EventshProxyModule) and were the one domain
    // with nothing stored locally.
    EventsMirrorModule,
    // Events' own follow-on modules (rsvp, coupons, stalls) land here too,
    // per the event-ops port plan.
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
