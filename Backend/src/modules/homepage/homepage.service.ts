import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { HomeConfig, HomeConfigDocument } from './entities/home-config.entity';
import { Consultation, ConsultationDocument } from './entities/consultation.entity';
import { SaveHomeConfigDto } from './dto/homepage.dto';

@Injectable()
export class HomepageService {
  constructor(
    @InjectModel(HomeConfig.name) private readonly config: Model<HomeConfigDocument>,
    @InjectModel(Consultation.name) private readonly consultations: Model<ConsultationDocument>,
  ) {}

  async getConfig() {
    const c = await this.config.findOne({ key: 'singleton' }).lean().exec();
    return {
      slides: c?.slides ?? [],
      tips: c?.tips ?? [],
      chatEnabled: c?.chatEnabled ?? false,
      offerings: c?.offerings ?? [],
    };
  }

  /** Keep one entry per known row; links must be a site path or an https address, pictures an upload, a shipped image or https. */
  private cleanOfferings(list: NonNullable<SaveHomeConfigDto['offerings']>) {
    const okLink = (v: string) => v === '' || v.startsWith('/') && !v.startsWith('//') || /^https:\/\//.test(v);
    const okImage = (v: string) => v === '' || v.startsWith('/uploads/') || v.startsWith('/Images/') || /^https:\/\//.test(v);
    const seen = new Set<string>();
    const out: { key: string; show: boolean; eyebrow: string; title: string; body: string; points: string[]; cta: string; href: string; image: string; alt: string }[] = [];
    for (const o of list) {
      if (seen.has(o.key)) continue;
      seen.add(o.key);
      const href = (o.href ?? '').trim(), image = (o.image ?? '').trim();
      if (!okLink(href)) throw new BadRequestException('A button link must start with / or https://.');
      if (!okImage(image)) throw new BadRequestException('That picture address is not allowed. Upload a picture instead.');
      out.push({
        key: o.key, show: o.show !== false, eyebrow: (o.eyebrow ?? '').trim(), title: (o.title ?? '').trim(), body: (o.body ?? '').trim(),
        points: (o.points ?? []).map((p) => p.trim()).filter(Boolean), cta: (o.cta ?? '').trim(), href, image, alt: (o.alt ?? '').trim(),
      });
    }
    return out;
  }

  async saveConfig(dto: SaveHomeConfigDto) {
    const set: Record<string, unknown> = {};
    if (dto.slides) set.slides = dto.slides.filter((s) => s.src.startsWith('/uploads/') || /^https?:\/\//.test(s.src));
    if (dto.tips) set.tips = dto.tips.map((t) => t.trim()).filter(Boolean);
    if (dto.offerings) set.offerings = this.cleanOfferings(dto.offerings);
    if (dto.chatEnabled !== undefined) set.chatEnabled = dto.chatEnabled;
    await this.config.updateOne({ key: 'singleton' }, { $set: set, $setOnInsert: { key: 'singleton' } }, { upsert: true }).exec();
    return this.getConfig();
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
