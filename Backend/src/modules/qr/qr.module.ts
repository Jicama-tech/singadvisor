import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QrLink, QrLinkSchema } from './entities/qr-link.entity';
import { QrController } from './qr.controller';
import { QrService } from './qr.service';

/** Settings → Sharing: dynamic QR codes (a printed code that points at an address of ours, so its destination can change later). */
@Module({
  imports: [MongooseModule.forFeature([{ name: QrLink.name, schema: QrLinkSchema }])],
  controllers: [QrController],
  providers: [QrService],
})
export class QrModule {}
