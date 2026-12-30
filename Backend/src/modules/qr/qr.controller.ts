import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Redirect, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TabsGuard } from '../../common/guards/tabs.guard';
import { Tabs } from '../../common/decorators/tabs.decorator';
import { CreateQrLinkDto, UpdateQrLinkDto } from './dto/qr-link.dto';
import { QrService } from './qr.service';

type AdminReq = Request & { user?: { sub?: string; email?: string } };

@Controller('qr')
export class QrController {
  constructor(private readonly qr: QrService) {}

  /** Public: what a scanned QR opens. A 302 (not 301) so browsers never cache it and a changed destination applies at once. */
  @Get('go/:code')
  @Redirect()
  async go(@Param('code') code: string) {
    const site = (process.env.SITE_URL || 'https://singadvisor.com').replace(/\/+$/, '');
    return { url: await this.qr.go(code, site), statusCode: 302 };
  }

  @Get() @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('settings')
  list() { return this.qr.list(); }

  @Post() @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('settings')
  create(@Req() req: AdminReq, @Body() dto: CreateQrLinkDto) { return this.qr.create(dto, req.user?.email ?? req.user?.sub ?? 'admin'); }

  @Patch(':id') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('settings')
  update(@Param('id') id: string, @Body() dto: UpdateQrLinkDto) { return this.qr.update(id, dto); }

  @Delete(':id') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('settings')
  remove(@Param('id') id: string) { return this.qr.remove(id); }
}
