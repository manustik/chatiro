import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TenantService } from './tenant.service';
import { SupabaseGuard, CurrentUser } from '../auth';
import {
  CreateTenantSchema,
  UpdateTenantConfigSchema,
} from '@chatiro/dtos';
import { SECTOR_TEMPLATES } from './sector-templates';

@Controller('tenant')
export class TenantController {
  constructor(private tenantService: TenantService) {}

  @Get('me')
  @UseGuards(SupabaseGuard)
  async getMyTenant(@CurrentUser('id') userId: string) {
    const tenants = await this.tenantService.findAllByOwner(userId);
    if (!tenants.length) return { tenant: null, tenants: [], planLimits: null };
    const planLimits = this.tenantService.getPlanLimits(tenants[0].plan);
    return { tenant: tenants[0], tenants, planLimits };
  }

  @Post()
  @UseGuards(SupabaseGuard)
  async create(
    @CurrentUser('id') userId: string,
    @Body() body: any,
  ) {
    const data = CreateTenantSchema.parse(body);
    const tenant = await this.tenantService.create({
      ...data,
      ownerId: userId,
    });
    return { tenant };
  }

  @Patch(':id/config')
  @UseGuards(SupabaseGuard)
  async updateConfig(
    @CurrentUser('id') userId: string,
    @Param('id') tenantId: string,
    @Body() body: any,
  ) {
    const data = UpdateTenantConfigSchema.parse(body);
    const tenant = await this.tenantService.updateConfig(
      tenantId,
      userId,
      data,
    );
    return { tenant };
  }

  @Get('sector-templates')
  getSectorTemplates() {
    return { templates: Object.values(SECTOR_TEMPLATES) };
  }

  @Get('slug/check')
  async checkSlug(@Query('slug') slug: string) {
    const available = await this.tenantService.isSlugAvailable(slug);
    return { slug, available };
  }

  @Post(':id/apply-template')
  @UseGuards(SupabaseGuard)
  async applyTemplate(
    @Param('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { sector: string },
  ) {
    const template = SECTOR_TEMPLATES[body.sector];
    if (!template) throw new BadRequestException('Unknown sector');

    const tenant = await this.tenantService.applyTemplate(tenantId, userId, template);
    return { tenant };
  }

  @Delete(':id')
  @UseGuards(SupabaseGuard)
  async deleteTenant(
    @CurrentUser('id') userId: string,
    @Param('id') tenantId: string,
  ) {
    await this.tenantService.deleteTenant(tenantId, userId);
    return { ok: true };
  }
}
