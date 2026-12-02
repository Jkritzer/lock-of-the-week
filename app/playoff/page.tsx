import { prisma } from "@/lib/db";
import { getCurrentParticipant } from "@/lib/identity";
import { getTeamLogo } from "@/lib/teamLogos";
import { getPlayoffSeasonYear, ROUND_LABELS, ROUND_ORDER } from "@/lib/playoff";
import PlayoffBoard, { type PlayoffBoardRound } from "@/components/PlayoffBoard";

export const dynamic = "force-dynamic";

export default async function PlayoffPage() {
  const seasonYear = await getPlayoffSeasonYear();
  const [games, participants, currentParticipant] = await Promise.all([
    prisma.playoffGame.findMany({
      where: { seasonYear },
      orderBy: { commenceTime: "asc" },
      include: { picks: { include: { participant: true } } },
    }),
    prisma.participant.findMany({ orderBy: { name: "asc" } }),
    getCurrentParticipant(),
  ]);
  const now = new Date();

  const rounds: PlayoffBoardRound[] = ROUND_ORDER.map((round) => ({
    key: round,
    label: ROUND_LABELS[round],
    games: games
      .filter((g) => g.round === round)
      .map((g) => {
        const mine = currentParticipant ? g.picks.find((p) => p.participantId === currentParticipant.id) : undefined;
        const kickedOff = g.commenceTime <= now;
        return {
          id: g.id,
          label: g.label,
          commenceTime: g.commenceTime.toISOString(),
          status: g.status,
          homeTeam: g.homeTeam,
          awayTeam: g.awayTeam,
          homeSeed: g.homeSeed,
          awaySeed: g.awaySeed,
          homeLogo: g.homeTeam ? getTeamLogo(g.homeTeam) : null,
          awayLogo: g.awayTeam ? getTeamLogo(g.awayTeam) : null,
          homeSpread: g.homeSpread,
          homeScore: g.homeScore,
          awayScore: g.awayScore,
          myPick: mine
            ? { team: mine.pickedTeam, spread: mine.spreadAtPick, result: mine.result, coverMargin: mine.coverMargin }
            : null,
          pickCount: g.picks.length,
          revealedPicks: kickedOff
            ? g.picks
                .map((p) => ({ name: p.participant.name, team: p.pickedTeam, spread: p.spreadAtPick, result: p.result }))
                .sort((a, b) => a.name.localeCompare(b.name))
            : null,
        };
      }),
  })).filter((r) => r.games.length > 0);

  return (
    <PlayoffBoard
      title={`College Football Playoff · ${seasonYear}`}
      participants={participants.map((p) => ({ id: p.id, name: p.name }))}
      initialParticipant={currentParticipant ? { id: currentParticipant.id, name: currentParticipant.name } : null}
      rounds={rounds}
    />
  );
}
