-- CreateEnum
CREATE TYPE "PlayoffRound" AS ENUM ('FIRST_ROUND', 'QUARTERFINAL', 'SEMIFINAL', 'CHAMPIONSHIP');

-- CreateTable
CREATE TABLE "PlayoffGame" (
    "id" TEXT NOT NULL,
    "espnEventId" TEXT NOT NULL,
    "seasonYear" INTEGER NOT NULL,
    "round" "PlayoffRound" NOT NULL,
    "label" TEXT NOT NULL,
    "homeTeam" TEXT,
    "awayTeam" TEXT,
    "homeSeed" INTEGER,
    "awaySeed" INTEGER,
    "commenceTime" TIMESTAMP(3) NOT NULL,
    "oddsEventId" TEXT,
    "homeSpread" DOUBLE PRECISION,
    "status" "GameStatus" NOT NULL DEFAULT 'SCHEDULED',
    "homeScore" INTEGER,
    "awayScore" INTEGER,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayoffGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayoffPick" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "pickedTeam" TEXT NOT NULL,
    "spreadAtPick" DOUBLE PRECISION NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "result" "PickResult" NOT NULL DEFAULT 'PENDING',
    "coverMargin" DOUBLE PRECISION,

    CONSTRAINT "PlayoffPick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayoffGame_espnEventId_key" ON "PlayoffGame"("espnEventId");

-- CreateIndex
CREATE INDEX "PlayoffGame_seasonYear_idx" ON "PlayoffGame"("seasonYear");

-- CreateIndex
CREATE INDEX "PlayoffPick_gameId_idx" ON "PlayoffPick"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayoffPick_participantId_gameId_key" ON "PlayoffPick"("participantId", "gameId");

-- AddForeignKey
ALTER TABLE "PlayoffPick" ADD CONSTRAINT "PlayoffPick_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayoffPick" ADD CONSTRAINT "PlayoffPick_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "PlayoffGame"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

