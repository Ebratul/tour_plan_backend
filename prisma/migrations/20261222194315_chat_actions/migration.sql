-- CreateEnum
CREATE TYPE "ChatActionKind" AS ENUM ('BUS_TICKET', 'HOTEL_BOOKING', 'TOUR_PLAN');

-- CreateEnum
CREATE TYPE "ChatActionStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'FAILED');

-- CreateTable
CREATE TABLE "ChatAction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "ChatActionKind" NOT NULL,
    "status" "ChatActionStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB NOT NULL,
    "summary" JSONB NOT NULL,
    "total" INTEGER NOT NULL DEFAULT 0,
    "resultId" TEXT,
    "error" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ChatAction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChatAction_userId_status_idx" ON "ChatAction"("userId", "status");

-- CreateIndex
CREATE INDEX "ChatAction_status_idx" ON "ChatAction"("status");

-- AddForeignKey
ALTER TABLE "ChatAction" ADD CONSTRAINT "ChatAction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

