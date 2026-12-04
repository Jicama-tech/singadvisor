import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HomeConfig, HomeConfigSchema } from './entities/home-config.entity';
import { Consultation, ConsultationSchema } from './entities/consultation.entity';
import { HomepageController } from './homepage.controller';
import { HomepageService } from './homepage.service';
import { CrmModule } from '../crm/crm.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: HomeConfig.name, schema: HomeConfigSchema },
      { name: Consultation.name, schema: ConsultationSchema },
    ]),
    CrmModule,
  ],
  controllers: [HomepageController],
  providers: [HomepageService],
})
export class HomepageModule {}
