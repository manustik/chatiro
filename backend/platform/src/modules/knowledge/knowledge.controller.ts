import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { KnowledgeService } from './knowledge.service';

@Controller('knowledge')
export class KnowledgeController {
  private readonly logger = new Logger(KnowledgeController.name);

  constructor(private knowledgeService: KnowledgeService) {}

  @Post(':tenantId/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    }),
  )
  async upload(
    @Param('tenantId') tenantId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    this.logger.log(
      `Upload: ${file.originalname} (${file.size} bytes) for tenant ${tenantId}`,
    );

    const doc = await this.knowledgeService.uploadDocument(tenantId, file);
    return { document: doc };
  }

  @Get(':tenantId')
  async list(@Param('tenantId') tenantId: string) {
    const documents = await this.knowledgeService.listDocuments(tenantId);
    return { documents };
  }

  @Delete(':tenantId/:documentId')
  async delete(
    @Param('tenantId') tenantId: string,
    @Param('documentId') documentId: string,
  ) {
    await this.knowledgeService.deleteDocument(tenantId, documentId);
    return { ok: true };
  }

  @Get(':tenantId/search')
  async search(
    @Param('tenantId') tenantId: string,
    @Query('query') query: string,
    @Query('topK') topK?: string,
  ) {
    if (!query) {
      throw new BadRequestException('query parameter is required');
    }

    const chunks = await this.knowledgeService.searchChunks(
      tenantId,
      query,
      topK ? parseInt(topK, 10) : 5,
    );
    return { chunks };
  }
}
