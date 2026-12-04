import { Module } from '@nestjs/common';
import { QwenService } from './qwen.service';
import { AssistantService } from './assistant.service';
import { AssistantController } from './assistant.controller';

@Module({
  controllers: [AssistantController],
  providers: [QwenService, AssistantService],
  exports: [QwenService],
})
export class AiModule {}
