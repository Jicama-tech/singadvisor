import { Injectable, NotFoundException, UnauthorizedException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { googleClientId, verifyGoogleCredential } from '../../common/utils/google-identity';
import { Todo, TodoDocument } from './entities/todo.entity';
import { CreateTodoDto, UpdateTodoDto } from './dto/todo.dto';

const MAX_PER_MEMBER = 100;

@Injectable()
export class TodosService {
  constructor(
    @InjectModel(Todo.name) private readonly model: Model<TodoDocument>,
    private readonly config: ConfigService,
  ) {}

  /** The owner is whoever Google's signed token says — never a body field. */
  private async owner(credential: string | undefined): Promise<string> {
    if (!credential) throw new UnauthorizedException('Sign in to use your to-do list.');
    const clientId = googleClientId(this.config);
    if (!clientId) throw new ServiceUnavailableException('Sign-in is not configured.');
    return (await verifyGoogleCredential(clientId, credential)).sub;
  }

  async list(credential: string | undefined) {
    const sub = await this.owner(credential);
    return this.model.find({ ownerSub: sub }).sort({ done: 1, createdAt: -1 }).limit(MAX_PER_MEMBER).lean().exec();
  }

  async create(credential: string | undefined, dto: CreateTodoDto) {
    const sub = await this.owner(credential);
    if ((await this.model.countDocuments({ ownerSub: sub })) >= MAX_PER_MEMBER) {
      throw new ServiceUnavailableException('Your to-do list is full — clear some items first.');
    }
    return this.model.create({ ownerSub: sub, title: dto.title.trim(), href: dto.href ?? '' });
  }

  async update(credential: string | undefined, id: string, dto: UpdateTodoDto) {
    const sub = await this.owner(credential);
    if (!isValidObjectId(id)) throw new NotFoundException();
    const patch: Partial<Todo> = {};
    if (dto.done !== undefined) patch.done = dto.done;
    if (dto.title !== undefined) patch.title = dto.title.trim();
    const doc = await this.model.findOneAndUpdate({ _id: id, ownerSub: sub }, patch, { new: true }).exec();
    if (!doc) throw new NotFoundException();
    return doc;
  }

  async remove(credential: string | undefined, id: string) {
    const sub = await this.owner(credential);
    if (!isValidObjectId(id)) throw new NotFoundException();
    const res = await this.model.deleteOne({ _id: id, ownerSub: sub }).exec();
    if (!res.deletedCount) throw new NotFoundException();
    return { ok: true };
  }
}
