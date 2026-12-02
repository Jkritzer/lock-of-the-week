import { prisma } from "@/lib/db";
import { playoffSeasonYear } from "@/lib/espnPlayoff";
import type { StandingsRow } from "@/lib/leaderboard";

export const ROUND_ORDER = ["FIRST_ROUND", "QUARTERFINAL", "SEMIFINAL", "CHAMPIONSHIP"] as const;

export const ROUND_LABELS: Record<(typeof ROUND_ORDER)[number], string> = {
  FIRST_ROUND: "First Round",
  QUARTERFINAL: "Quarterfinals",
  SEMIFINAL: "Semifinals",
  CHAMPIONSHIP: "National Championship",
};

/** The season to show: the current one if ESPN has listed its playoff yet, otherwise the latest we have. */
export async function getPlayoffSeasonYear(): Promise<number> {
  const current = playoffSeasonYear();
  const hasCurrent = await prisma.playoffGame.findFirst({ where: { seasonYear: current } });
  if (hasCurrent) return current;
  const latest = await prisma.playoffGame.findFirst({ orderBy: { seasonYear: "desc" } });
  return latest?.seasonYear ?? current;
}

/**
 * Playoff leaderboard — tracked completely separately from Lock of the Week.
 * Same ranking rule: net wins (wins − losses), then total cover margin.
 */
export async function getPlayoffStandings(seasonYear: number): Promise<StandingsRow[]> {
  const participants = await prisma.participant.findMany({
    include: {
      playoffPicks: {
        where: { result: { not: "PENDING" }, game: { seasonYear } },
      },
    },
  });

  const standings = participants.map((p) => ({
    participantId: p.id,
    name: p.name,
    wins: p.playoffPicks.filter((pick) => pick.result === "WIN").length,
    losses: p.playoffPicks.filter((pick) => pick.result === "LOSS").length,
    pushes: p.playoffPicks.filter((pick) => pick.result === "PUSH").length,
    totalCoverMargin: p.playoffPicks.reduce((sum, pick) => sum + (pick.coverMargin ?? 0), 0),
  }));

  standings.sort((a, b) => {
    const net = b.wins - b.losses - (a.wins - a.losses);
    if (net !== 0) return net;
    return b.totalCoverMargin - a.totalCoverMargin;
  });

  return standings;
}
