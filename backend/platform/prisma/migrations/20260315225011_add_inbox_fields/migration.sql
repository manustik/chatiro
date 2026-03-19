/*
  Warnings:

  - You are about to drop the column `embedding` on the `KnowledgeChunk` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "KnowledgeChunk" DROP COLUMN "embedding";

-- AlterTable
ALTER TABLE "WhatsAppConversation" ADD COLUMN     "assignedTo" TEXT,
ADD COLUMN     "contactName" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'open',
ADD COLUMN     "unreadCount" INTEGER NOT NULL DEFAULT 0;
