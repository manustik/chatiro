import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  ForbiddenException,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';
import { TenantService } from '../tenant';

@Controller('tenant/:tenantId/knowledge')
@UseGuards(SupabaseGuard)
export class KnowledgeBffController {
  private readonly logger = new Logger(KnowledgeBffController.name);
  private readonly platformUrl: string;
  private searchRateLimit = new Map<string, number[]>();

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private tenantService: TenantService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  private async verifyOwnership(
    tenantId: string,
    userId: string,
  ) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
    return tenant;
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async upload(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const tenant = await this.verifyOwnership(tenantId, userId);

    // Check document limit
    const limits = this.tenantService.getPlanLimits(tenant.plan);
    if (limits.maxDocs !== -1) {
      const listRes = await fetch(`${this.platformUrl}/api/v1/knowledge/${tenantId}`);
      if (listRes.ok) {
        const docs = (await listRes.json()) as { documents: any[] };
        if (docs.documents && docs.documents.length >= limits.maxDocs) {
          throw new ForbiddenException(
            `Tu plan permite un maximo de ${limits.maxDocs} documentos. Elimina uno o mejora tu plan.`,
          );
        }
      }
    }

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );

    const res = await fetch(
      `${this.platformUrl}/api/v1/knowledge/${tenantId}/upload`,
      { method: 'POST', body: formData },
    );

    if (!res.ok) {
      this.logger.error(`Platform upload error: ${res.status}`);
      throw new Error('Failed to upload document');
    }

    return res.json();
  }

  @Get()
  async list(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/knowledge/${tenantId}`,
    );
    if (!res.ok) {
      this.logger.error(`Platform list error: ${res.status}`);
      throw new Error('Failed to list documents');
    }

    return res.json();
  }

  @Delete(':documentId')
  async delete(
    @Param('tenantId') tenantId: string,
    @Param('documentId') documentId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/knowledge/${tenantId}/${documentId}`,
      { method: 'DELETE' },
    );
    if (!res.ok) {
      this.logger.error(`Platform delete error: ${res.status}`);
      throw new Error('Failed to delete document');
    }

    return res.json();
  }

  @Post('test-search')
  async testSearch(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { query: string },
  ) {
    if (!body.query?.trim()) {
      throw new BadRequestException('query is required');
    }

    // Rate limit: max 10 searches per minute per user
    const now = Date.now();
    const timestamps = this.searchRateLimit.get(userId) || [];
    const recent = timestamps.filter((t) => now - t < 60_000);
    if (recent.length >= 10) {
      throw new BadRequestException(
        'Too many searches. Try again in a minute.',
      );
    }
    recent.push(now);
    this.searchRateLimit.set(userId, recent);

    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/knowledge/${tenantId}/search?query=${encodeURIComponent(body.query)}&topK=5`,
    );
    if (!res.ok) {
      this.logger.error(`Platform search error: ${res.status}`);
      throw new Error('Failed to search knowledge base');
    }

    return res.json();
  }
}
