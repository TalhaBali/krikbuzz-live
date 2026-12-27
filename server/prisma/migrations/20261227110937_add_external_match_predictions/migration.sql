/*
  Warnings:

  - A unique constraint covering the columns `[userId,externalMatchId,innings,over]` on the table `Prediction` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Prediction" DROP CONSTRAINT "Prediction_matchId_fkey";

-- AlterTable
ALTER TABLE "Prediction" ADD COLUMN     "externalMatchId" TEXT,
ALTER COLUMN "matchId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Prediction_externalMatchId_innings_over_idx" ON "Prediction"("externalMatchId", "innings", "over");

-- CreateIndex
CREATE UNIQUE INDEX "Prediction_userId_externalMatchId_innings_over_key" ON "Prediction"("userId", "externalMatchId", "innings", "over");

-- AddForeignKey
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE SET NULL ON UPDATE CASCADE;
