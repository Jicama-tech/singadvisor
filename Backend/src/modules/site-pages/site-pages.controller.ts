import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SitePagesService } from './site-pages.service';

/**
 * Editing pages needs only a signed-in admin session, the same level as the Landing page. The public read returns
 * the visible blocks of one page.
 */
@Controller('site-pages')
export class SitePagesController {
  constructor(private readonly service: SitePagesService) {}

  @Get('admin/list')
  @UseGuards(JwtAuthGuard)
  list() {
    return this.service.list();
  }

  @Get('admin/:slug')
  @UseGuards(JwtAuthGuard)
  getAdmin(@Param('slug') slug: string) {
    return this.service.getAdmin(slug);
  }

  @Put('admin/:slug')
  @UseGuards(JwtAuthGuard)
  save(@Param('slug') slug: string, @Body() body: { title?: string; header?: unknown; blocks?: unknown; texts?: unknown; images?: unknown }) {
    return this.service.save(slug, body ?? {});
  }

  @Post('admin')
  @UseGuards(JwtAuthGuard)
  create(@Body() body: { slug?: string; title?: string }) {
    return this.service.createCustom(String(body?.slug ?? '').trim().toLowerCase(), String(body?.title ?? ''));
  }

  @Delete('admin/:slug')
  @UseGuards(JwtAuthGuard)
  remove(@Param('slug') slug: string) {
    return this.service.removeCustom(slug);
  }

  @Get(':slug')
  getPublic(@Param('slug') slug: string) {
    return this.service.getPublic(slug);
  }
}
