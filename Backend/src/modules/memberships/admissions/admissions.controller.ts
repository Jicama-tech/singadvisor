import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TabsGuard } from '../../../common/guards/tabs.guard';
import { Tabs } from '../../../common/decorators/tabs.decorator';
import { AdmissionsService } from './admissions.service';
import { ApplyDto, DeclineDto, ExemptionsDto, MineDto, ScheduleInterviewDto } from './dto/admissions.dto';

@Controller('admissions')
export class AdmissionsController {
  constructor(private readonly service: AdmissionsService) {}

  // ── Public ──
  @Get('tracks') tracks() { return this.service.tracks(); }
  @Post('apply') apply(@Body() dto: ApplyDto) { return this.service.apply(dto); }
  @Post('mine') mine(@Body() dto: MineDto) { return this.service.mine(dto); }

  // ── Staff ──
  @Get('admin') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  list(@Query('stage') stage?: string) { return this.service.list(stage); }

  @Post('admin/:id/approve') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  approve(@Param('id') id: string, @Body() dto: ExemptionsDto, @Req() req: any) { return this.service.approve(id, by(req), dto?.examExemptCourseIds, dto?.optionalTestIds).then(ok); }

  @Post('admin/:id/interview') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  schedule(@Param('id') id: string, @Body() dto: ScheduleInterviewDto, @Req() req: any) { return this.service.schedule(id, dto, by(req)).then(ok); }

  @Post('admin/:id/ready') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  ready(@Param('id') id: string, @Body() dto: ExemptionsDto, @Req() req: any) { return this.service.ready(id, by(req), dto?.examExemptCourseIds, dto?.optionalTestIds).then(ok); }

  @Post('admin/:id/exemptions') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  exemptions(@Param('id') id: string, @Body() dto: ExemptionsDto, @Req() req: any) { return this.service.setExemptions(id, dto.examExemptCourseIds ?? [], by(req), dto.optionalTestIds).then(ok); }

  @Post('admin/:id/decline') @UseGuards(JwtAuthGuard, TabsGuard) @Tabs('crm', 'applications')
  decline(@Param('id') id: string, @Body() dto: DeclineDto, @Req() req: any) { return this.service.decline(id, dto, by(req)).then(ok); }
}

const by = (req: any): string => String(req?.user?.email ?? req?.user?.sub ?? 'admin');
const ok = () => ({ ok: true });
