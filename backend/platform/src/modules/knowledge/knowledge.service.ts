import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';

@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);
  private readonly openaiApiKey: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.openaiApiKey = this.config.getOrThrow('OPENAI_API_KEY');
  }

  async uploadDocument(
    tenantId: string,
    file: { originalname: string; buffer: Buffer; size: number },
  ) {
    const fileType = this.getFileType(file.originalname);
    if (!fileType) {
      throw new Error('Unsupported file type. Allowed: pdf, txt, md');
    }

    const doc = await this.prisma.knowledgeDocument.create({
      data: {
        tenantId,
        fileName: file.originalname,
        fileType,
        fileSize: file.size,
        status: 'processing',
      },
    });

    // Process async — don't block the upload response
    this.processDocument(doc.id, tenantId, fileType, file.buffer).catch(
      (err) => {
        this.logger.error(`Failed to process document ${doc.id}`, err);
      },
    );

    return doc;
  }

  async listDocuments(tenantId: string) {
    return this.prisma.knowledgeDocument.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        chunksCount: true,
        status: true,
        errorMsg: true,
        createdAt: true,
      },
    });
  }

  async deleteDocument(tenantId: string, documentId: string) {
    // Cascade deletes chunks automatically
    await this.prisma.knowledgeDocument.deleteMany({
      where: { id: documentId, tenantId },
    });
  }

  async searchChunks(tenantId: string, query: string, topK = 5) {
    const embedding = await this.generateEmbedding(query);
    const vectorStr = `[${embedding.join(',')}]`;

    const chunks: { id: string; content: string; similarity: number }[] =
      await this.prisma.$queryRawUnsafe(
        `SELECT id, content, 1 - (embedding <=> $1::vector) AS similarity
         FROM "KnowledgeChunk"
         WHERE "tenantId" = $2 AND embedding IS NOT NULL
         ORDER BY embedding <=> $1::vector
         LIMIT $3`,
        vectorStr,
        tenantId,
        topK,
      );

    return chunks;
  }

  private async processDocument(
    documentId: string,
    tenantId: string,
    fileType: string,
    buffer: Buffer,
  ) {
    try {
      // Extract text
      const text = await this.extractText(fileType, buffer);
      if (!text.trim()) {
        await this.prisma.knowledgeDocument.update({
          where: { id: documentId },
          data: { status: 'error', errorMsg: 'No text content found' },
        });
        return;
      }

      // Chunk
      const chunks = this.chunkText(text);

      // Generate embeddings in batches
      const embeddings = await this.generateEmbeddings(
        chunks.map((c) => c.content),
      );

      // Save chunks with embeddings
      for (let i = 0; i < chunks.length; i++) {
        const chunkId = crypto.randomUUID();
        const vectorStr = `[${embeddings[i].join(',')}]`;

        await this.prisma.$executeRawUnsafe(
          `INSERT INTO "KnowledgeChunk" (id, "tenantId", "documentId", content, "chunkIndex", "createdAt", embedding)
           VALUES ($1, $2, $3, $4, $5, NOW(), $6::vector)`,
          chunkId,
          tenantId,
          documentId,
          chunks[i].content,
          chunks[i].index,
          vectorStr,
        );
      }

      // Update document status
      await this.prisma.knowledgeDocument.update({
        where: { id: documentId },
        data: { status: 'ready', chunksCount: chunks.length },
      });

      this.logger.log(
        `Document ${documentId} processed: ${chunks.length} chunks`,
      );
    } catch (err) {
      this.logger.error(`Document processing failed: ${documentId}`, err);
      await this.prisma.knowledgeDocument.update({
        where: { id: documentId },
        data: {
          status: 'error',
          errorMsg: err instanceof Error ? err.message : 'Processing failed',
        },
      });
    }
  }

  private async extractText(fileType: string, buffer: Buffer): Promise<string> {
    if (fileType === 'txt' || fileType === 'md') {
      return buffer.toString('utf-8');
    }

    if (fileType === 'pdf') {
      const { PDFParse } = await import('pdf-parse');
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      const result = await parser.getText();
      await parser.destroy();
      return result.text;
    }

    throw new Error(`Unsupported file type: ${fileType}`);
  }

  private chunkText(
    text: string,
    maxChunkSize = 1500,
    overlap = 200,
  ): { content: string; index: number }[] {
    // Split by paragraphs first
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim());
    const chunks: { content: string; index: number }[] = [];
    let current = '';
    let chunkIndex = 0;

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) continue;

      if (current.length + trimmed.length + 2 <= maxChunkSize) {
        current += (current ? '\n\n' : '') + trimmed;
      } else {
        // Current chunk is big enough, save it
        if (current) {
          chunks.push({ content: current, index: chunkIndex++ });
        }

        // If paragraph itself is too big, split by sentences
        if (trimmed.length > maxChunkSize) {
          const subChunks = this.splitLongText(trimmed, maxChunkSize, overlap);
          for (const sub of subChunks) {
            chunks.push({ content: sub, index: chunkIndex++ });
          }
          current = '';
        } else {
          // Start new chunk with overlap from previous
          const overlapText = current
            ? current.slice(-overlap).trim()
            : '';
          current = overlapText
            ? overlapText + '\n\n' + trimmed
            : trimmed;
        }
      }
    }

    if (current.trim()) {
      chunks.push({ content: current.trim(), index: chunkIndex });
    }

    return chunks;
  }

  private splitLongText(
    text: string,
    maxSize: number,
    overlap: number,
  ): string[] {
    const results: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + maxSize;
      if (end < text.length) {
        // Try to break at a sentence boundary
        const lastPeriod = text.lastIndexOf('.', end);
        if (lastPeriod > start + maxSize / 2) {
          end = lastPeriod + 1;
        }
      }
      results.push(text.slice(start, end).trim());
      start = end - overlap;
    }

    return results;
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    const [embedding] = await this.generateEmbeddings([text]);
    return embedding;
  }

  private async generateEmbeddings(texts: string[]): Promise<number[][]> {
    // OpenAI supports batch embeddings (up to ~2048 inputs)
    const batchSize = 100;
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);

      const res = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: batch,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`OpenAI embeddings error ${res.status}: ${errBody}`);
      }

      const data = (await res.json()) as {
        data: { embedding: number[] }[];
      };
      allEmbeddings.push(...data.data.map((d) => d.embedding));
    }

    return allEmbeddings;
  }

  private getFileType(filename: string): string | null {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'txt' || ext === 'md') return ext;
    return null;
  }
}
