import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { SupabaseGuard, CurrentUser } from '../auth';
import { CreateCampaignSchema } from '@chatiro/dtos';
import { CampaignsService } from './campaigns.service';

@Controller('tenant/:tenantId/campaigns')
@UseGuards(SupabaseGuard)
export class CampaignsController {
  constructor(private campaignsService: CampaignsService) {}

  @Get()
  async list(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    const campaigns = await this.campaignsService.list(tenantId, userId);
    return { campaigns };
  }

  @Post()
  async create(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: unknown,
  ) {
    const data = CreateCampaignSchema.parse(body);
    const campaign = await this.campaignsService.create(tenantId, userId, data);
    return { campaign };
  }

  @Get(':id')
  async detail(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    const campaign = await this.campaignsService.detail(tenantId, userId, id);
    return { campaign };
  }

  @Post(':id/send')
  async send(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    const campaign = await this.campaignsService.send(tenantId, userId, id);
    return { campaign };
  }

  @Delete(':id')
  async remove(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.campaignsService.remove(tenantId, userId, id);
    return { ok: true };
  }
}
