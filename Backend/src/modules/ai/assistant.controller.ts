import { Body, Controller, HttpException, HttpStatus, Ip, NotFoundException, Post } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HomeConfig, HomeConfigDocument } from '../homepage/entities/home-config.entity';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsString, MaxLength, ValidateNested } from 'class-validator';
import { AssistantService } from './assistant.service';

class TurnDto {
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @MaxLength(1000)
  content!: string;
}

class ChatDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => TurnDto)
  messages!: TurnDto[];
}

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;

/** Public, unauthenticated and backed by a paid LLM — so a small per-IP limit. */
@Controller('assistant')
export class AssistantController {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly service: AssistantService,
    @InjectModel(HomeConfig.name) private readonly config: Model<HomeConfigDocument>,
  ) {}

  @Post('chat')
  async chat(@Ip() ip: string, @Body() dto: ChatDto) {
    // Switched off in Settings -> Homepage: behave as if the assistant does not exist.
    const cfg = await this.config.findOne({ key: 'singleton' }, { chatEnabled: 1 }).lean().exec();
    if (!cfg?.chatEnabled) throw new NotFoundException();
    const now = Date.now();
    const recent = (this.hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_PER_WINDOW) {
      throw new HttpException('You are sending messages too quickly — please wait a moment.', HttpStatus.TOO_MANY_REQUESTS);
    }
    recent.push(now);
    this.hits.set(ip, recent);
    if (this.hits.size > 5000) this.hits.clear();
    return this.service.chat(dto.messages);
  }
}
