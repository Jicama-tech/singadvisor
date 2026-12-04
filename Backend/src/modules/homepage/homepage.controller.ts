import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { HomepageService } from './homepage.service';
import { CreateConsultationDto, SaveHomeConfigDto, UpdateConsultationStatusDto } from './dto/homepage.dto';

@Controller()
export class HomepageController {
  constructor(private readonly service: HomepageService) {}

  // ── Public ───────────────────────────────────────────────────────────
  @Get('homepage/config')
  config() {
    return this.service.getConfig();
  }

  @Get('consultations/taken')
  taken(@Query('from') from: string, @Query('to') to: string) {
    return this.service.taken(from, to);
  }

  @Post('consultations')
  book(@Body() dto: CreateConsultationDto) {
    return this.service.book(dto);
  }

  // ── Admin ────────────────────────────────────────────────────────────
  @Put('homepage/config')
  @UseGuards(JwtAuthGuard)
  save(@Body() dto: SaveHomeConfigDto) {
    return this.service.saveConfig(dto);
  }

  @Get('consultations')
  @UseGuards(JwtAuthGuard)
  list() {
    return this.service.list();
  }

  @Patch('consultations/:id/status')
  @UseGuards(JwtAuthGuard)
  setStatus(@Param('id') id: string, @Body() dto: UpdateConsultationStatusDto) {
    return this.service.setStatus(id, dto.status);
  }
}
