import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { SupabaseGuard, CurrentUser } from '../auth';
import { CreateAutomationSchema, UpdateAutomationSchema } from '@chatiro/dtos';
import { AutomationsService } from './automations.service';

@Controller('tenant/:tenantId/automations')
@UseGuards(SupabaseGuard)
export class AutomationsController {
  constructor(private automationsService: AutomationsService) {}

  @Get()
  async list(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    const automations = await this.automationsService.list(tenantId, userId);
    return { automations };
  }

  @Post()
  async create(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: unknown,
  ) {
    const data = CreateAutomationSchema.parse(body);
    const automation = await this.automationsService.create(tenantId, userId, data);
    return { automation };
  }

  @Get(':id')
  async detail(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    const automation = await this.automationsService.detail(tenantId, userId, id);
    return { automation };
  }

  @Patch(':id')
  async update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: unknown,
  ) {
    const data = UpdateAutomationSchema.parse(body);
    const automation = await this.automationsService.update(tenantId, userId, id, data);
    return { automation };
  }

  @Delete(':id')
  async remove(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.automationsService.remove(tenantId, userId, id);
    return { ok: true };
  }
}
