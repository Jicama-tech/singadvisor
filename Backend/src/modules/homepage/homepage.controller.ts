import { Body, Controller, Get, Param, Patch, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { HomepageService } from './homepage.service';
import { SaveHomeConfigDto, UpdateConsultationStatusDto } from './dto/homepage.dto';

@Controller()
export class HomepageController {
  constructor(private readonly service: HomepageService) {}

  // ── Public ───────────────────────────────────────────────────────────
  @Get('homepage/config')
  config() {
    return this.service.getConfig();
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
