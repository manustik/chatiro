import {
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/knowledge')
@UseGuards(SupabaseGuard)
export class KnowledgeBffController {
  private readonly logger = new Logger(KnowledgeBffController.name);
  private readonly platformUrl: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  private async getTenantId(userId: string): Promise<string> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { ownerId: userId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant.id;
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    }),
  )
  async upload(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const tenantId = await this.getTenantId(userId);

    // Forward file to Platform as multipart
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
  async list(@CurrentUser('id') userId: string) {
    const tenantId = await this.getTenantId(userId);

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
    @CurrentUser('id') userId: string,
    @Param('documentId') documentId: string,
  ) {
    const tenantId = await this.getTenantId(userId);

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
}
