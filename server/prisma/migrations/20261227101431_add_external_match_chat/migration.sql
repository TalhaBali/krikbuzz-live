-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_matchId_fkey";

-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN     "externalMatchId" TEXT,
ALTER COLUMN "matchId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "ChatMessage_externalMatchId_createdAt_idx" ON "ChatMessage"("externalMatchId", "createdAt");

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE SET NULL ON UPDATE CASCADE;
