import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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
    };
  }

  async saveConfig(dto: SaveHomeConfigDto) {
    const set: Record<string, unknown> = {};
    if (dto.slides) set.slides = dto.slides.filter((s) => s.src.startsWith('/uploads/') || /^https?:\/\//.test(s.src));
    if (dto.tips) set.tips = dto.tips.map((t) => t.trim()).filter(Boolean);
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
