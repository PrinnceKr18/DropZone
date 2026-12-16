/*
  Warnings:

  - Added the required column `expiresAt` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `requestedBy` to the `RoomRequest` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `RoomRequest` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Room_hostId_idx";

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "expiresAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "nowPlayingSongId" TEXT,
ADD COLUMN     "title" TEXT NOT NULL DEFAULT 'Party Room',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "RoomRequest" ADD COLUMN     "requestedBy" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "RoomVote" (
    "requestId" TEXT NOT NULL,
    "voterKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomVote_pkey" PRIMARY KEY ("requestId","voterKey")
);

-- CreateIndex
CREATE INDEX "Room_hostId_isActive_idx" ON "Room"("hostId", "isActive");

-- CreateIndex
CREATE INDEX "RoomRequest_roomId_requestedBy_status_idx" ON "RoomRequest"("roomId", "requestedBy", "status");

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_nowPlayingSongId_fkey" FOREIGN KEY ("nowPlayingSongId") REFERENCES "Song"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomVote" ADD CONSTRAINT "RoomVote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RoomRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
