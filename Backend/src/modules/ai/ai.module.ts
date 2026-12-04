import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HomeConfig, HomeConfigSchema } from '../homepage/entities/home-config.entity';
import { QwenService } from './qwen.service';
import { AssistantService } from './assistant.service';
import { AssistantController } from './assistant.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: HomeConfig.name, schema: HomeConfigSchema }])],
  controllers: [AssistantController],
  providers: [QwenService, AssistantService],
  exports: [QwenService],
})
export class AiModule {}
