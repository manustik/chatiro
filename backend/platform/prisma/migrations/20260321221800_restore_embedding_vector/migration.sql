-- Restore vector column that was accidentally dropped by Prisma
-- (Prisma doesn't support the vector type natively)
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE "KnowledgeChunk" ADD COLUMN IF NOT EXISTS "embedding" vector(1536);
