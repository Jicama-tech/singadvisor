import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SitePage, SitePageSchema } from './entities/site-page.entity';
import { SitePagesController } from './site-pages.controller';
import { SitePagesService } from './site-pages.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: SitePage.name, schema: SitePageSchema }])],
  controllers: [SitePagesController],
  providers: [SitePagesService],
})
export class SitePagesModule {}
