import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { CrmService } from '../crm/crm.service';
import { HomeConfig, HomeConfigDocument } from './entities/home-config.entity';
import { Consultation, ConsultationDocument } from './entities/consultation.entity';
import { CreateConsultationDto, SaveHomeConfigDto } from './dto/homepage.dto';

/** Mon..Sun. What the site offers until an admin saves their own hours. */
export const DEFAULT_WEEKLY_HOURS: number[][] = [[10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [], []];

const SG_OFFSET_MS = 8 * 3600_000;

/** Singapore "now" as {date, hour, dayIndex Mon=0}. */
function sgNow(now = new Date()) {
  const d = new Date(now.getTime() + SG_OFFSET_MS);
  return { date: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}
const dayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const addDays = (date: string, n: number) => new Date(new Date(`${date}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);

@Injectable()
export class HomepageService {
  private readonly logger = new Logger(HomepageService.name);

  constructor(
    @InjectModel(HomeConfig.name) private readonly config: Model<HomeConfigDocument>,
    @InjectModel(Consultation.name) private readonly consultations: Model<ConsultationDocument>,
    private readonly crm: CrmService,
  ) {}

  async getConfig() {
    const c = await this.config.findOne({ key: 'singleton' }).lean().exec();
    return {
      slides: c?.slides ?? [],
      tips: c?.tips ?? [],
      weeklyHours: c?.weeklyHours?.length === 7 ? c.weeklyHours : DEFAULT_WEEKLY_HOURS,
      daysOff: c?.daysOff ?? [],
      windowDays: c?.windowDays ?? 45,
      chatEnabled: c?.chatEnabled ?? false,
    };
  }

  async saveConfig(dto: SaveHomeConfigDto) {
    const set: Record<string, unknown> = {};
    if (dto.slides) set.slides = dto.slides.filter((s) => s.src.startsWith('/uploads/') || /^https?:\/\//.test(s.src));
    if (dto.tips) set.tips = dto.tips.map((t) => t.trim()).filter(Boolean);
    if (dto.weeklyHours) {
      if (dto.weeklyHours.length !== 7) throw new BadRequestException('weeklyHours needs seven days (Mon..Sun).');
      set.weeklyHours = dto.weeklyHours.map((hrs) => {
        if (!Array.isArray(hrs) || hrs.some((h) => !Number.isInteger(h) || h < 0 || h > 23)) {
          throw new BadRequestException('Hours must be whole numbers 0-23.');
        }
        return [...new Set(hrs)].sort((a, b) => a - b);
      });
    }
    if (dto.daysOff) set.daysOff = [...new Set(dto.daysOff)].sort();
    if (dto.windowDays !== undefined) set.windowDays = dto.windowDays;
    if (dto.chatEnabled !== undefined) set.chatEnabled = dto.chatEnabled;
    await this.config.updateOne({ key: 'singleton' }, { $set: set, $setOnInsert: { key: 'singleton' } }, { upsert: true }).exec();
    return this.getConfig();
  }

  /** Slots already held in a range — public, and deliberately without who. */
  async taken(from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new BadRequestException('from/to must be YYYY-MM-DD.');
    const rows = await this.consultations
      .find({ date: { $gte: from, $lte: to }, status: { $in: ['pending', 'confirmed'] } }, { date: 1, hour: 1, _id: 0 })
      .limit(2000)
      .lean()
      .exec();
    return rows;
  }

  async book(dto: CreateConsultationDto) {
    const cfg = await this.getConfig();
    const now = sgNow();
    if (dto.date <= now.date) throw new BadRequestException('Pick a day from tomorrow onwards.');
    if (dto.date > addDays(now.date, cfg.windowDays)) throw new BadRequestException('That day is too far ahead to book.');
    if (cfg.daysOff.includes(dto.date)) throw new BadRequestException('Mr Venkat is not available that day.');
    if (!cfg.weeklyHours[dayIndex(dto.date)].includes(dto.hour)) throw new BadRequestException('That time is not offered.');

    let doc: ConsultationDocument;
    try {
      doc = await this.consultations.create({
        date: dto.date,
        hour: dto.hour,
        name: dto.name.trim(),
        email: dto.email.toLowerCase(),
        phone: dto.phone ?? null,
        topic: dto.topic?.trim() ?? '',
      });
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new ConflictException('Sorry, that time was just taken — please pick another.');
      throw err;
    }
    this.crm
      .upsertContact({
        email: doc.email,
        name: doc.name,
        phone: doc.phone ?? undefined,
        source: { type: 'message', refId: doc._id, label: `Requested a consultation: ${doc.date} ${doc.hour}:00` },
      })
      .catch((e: unknown) => this.logger.warn(`CRM upsert failed for consultation: ${(e as Error)?.message}`));
    return { ok: true, date: doc.date, hour: doc.hour };
  }

  list() {
    return this.consultations.find().sort({ date: -1, hour: -1 }).limit(500).lean().exec();
  }

  async setStatus(id: string, status: 'pending' | 'confirmed' | 'cancelled') {
    if (!isValidObjectId(id)) throw new NotFoundException();
    try {
      const doc = await this.consultations.findByIdAndUpdate(id, { status }, { new: true }).exec();
      if (!doc) throw new NotFoundException();
      return doc;
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new ConflictException('Another live booking already holds that slot.');
      throw err;
    }
  }
}
