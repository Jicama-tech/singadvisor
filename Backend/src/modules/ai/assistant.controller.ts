import { Body, Controller, HttpException, HttpStatus, Ip, Post } from '@nestjs/common';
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

  constructor(private readonly service: AssistantService) {}

  @Post('chat')
  chat(@Ip() ip: string, @Body() dto: ChatDto) {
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
