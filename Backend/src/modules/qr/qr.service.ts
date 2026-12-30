import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { CreateQrLinkDto, UpdateQrLinkDto } from './dto/qr-link.dto';
import { QrLink, QrLinkDocument } from './entities/qr-link.entity';

/** No look-alike characters (0/o, 1/l/i): a code may one day be typed from a printed card. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function newCode(length = 7): string {
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const view = (d: QrLinkDocument) => ({
  id: String(d._id), label: d.label, code: d.code, url: d.url, active: d.active, scans: d.scans, lastScanAt: d.lastScanAt ?? null, createdAt: d.createdAt ?? null,
});

@Injectable()
export class QrService {
  constructor(@InjectModel(QrLink.name) private readonly model: Model<QrLinkDocument>) {}

  async list() {
    return (await this.model.find().sort({ createdAt: -1 }).exec()).map(view);
  }

  async create(dto: CreateQrLinkDto, by: string) {
    // a clash of two random 7-character codes is very unlikely; the unique index is what guarantees it, so retry on a duplicate
    for (let i = 0; i < 5; i++) {
      try {
        return view(await this.model.create({ label: dto.label?.trim() ?? '', url: dto.url.trim(), code: newCode(), createdBy: by }));
      } catch (e) {
        if ((e as { code?: number }).code !== 11000) throw e;
      }
    }
    throw new Error('Could not make a unique code. Please try again.');
  }

  private async find(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('QR code not found');
    const d = await this.model.findById(id).exec();
    if (!d) throw new NotFoundException('QR code not found');
    return d;
  }

  async update(id: string, dto: UpdateQrLinkDto) {
    const d = await this.find(id);
    if (dto.label !== undefined) d.label = dto.label.trim();
    if (dto.url !== undefined) d.url = dto.url.trim();
    if (dto.active !== undefined) d.active = dto.active;
    return view(await d.save());
  }

  async remove(id: string) {
    await this.find(id);
    await this.model.deleteOne({ _id: id }).exec();
    return { ok: true };
  }

  /** A scan: count it and say where to go. A switched-off or unknown code goes to `fallback` (the home page) rather than showing an error. */
  async go(code: string, fallback: string): Promise<string> {
    const d = await this.model.findOneAndUpdate({ code: String(code ?? '').toLowerCase(), active: true }, { $inc: { scans: 1 }, $set: { lastScanAt: new Date() } }).exec();
    return d?.url ?? fallback;
  }
}
