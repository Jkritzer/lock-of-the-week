import { prisma } from "@/lib/db";
import { areWeeklyPicksPaused, getOrCreateCurrentWeek, WEEKLY_PICKS_PAUSED_MESSAGE } from "@/lib/week";
import { getCurrentParticipant } from "@/lib/identity";
import { getTeamLogo } from "@/lib/teamLogos";
import PickBoard from "@/components/PickBoard";
import PickStatusList from "@/components/PickStatusList";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function LockPage() {
  const week = await getOrCreateCurrentWeek();
  const weekLabel = `Week ${week.weekNumber} · ${week.seasonYear}`;

  if (areWeeklyPicksPaused(week)) {
    const participants = await prisma.participant.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, picks: { where: { weekId: week.id }, select: { id: true } } },
    });

    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{weekLabel}</h1>
        <p className="mt-2 mb-6 text-sm text-zinc-600 dark:text-zinc-400">
          {WEEKLY_PICKS_PAUSED_MESSAGE}{" "}
          <Link href="/playoff" className="font-medium underline">Go to Playoff picks.</Link>
        </p>
        <PickStatusList
          roster={participants.map(({ id, name, picks }) => ({ id, name, submitted: picks.length }))}
          total={1}
        />
      </div>
    );
  }
  const [games, participants, currentParticipant, weekPicks] = await Promise.all([
    prisma.game.findMany({ where: { weekId: week.id }, orderBy: { commenceTime: "asc" } }),
    prisma.participant.findMany({ orderBy: { name: "asc" } }),
    getCurrentParticipant(),
    prisma.pick.findMany({ where: { weekId: week.id }, include: { participant: true, game: true } }),
  ]);
  const takenByTeam = new Map(weekPicks.map((p) => [`${p.gameId}:${p.pickedTeam}`, p.participant.name]));
  const pickByParticipant = new Map(weekPicks.map((p) => [p.participantId, p]));
  const now = new Date();

  const currentPick = currentParticipant
    ? await prisma.pick.findUnique({
        where: { participantId_weekId: { participantId: currentParticipant.id, weekId: week.id } },
      })
    : null;

  return (
    <PickBoard
      weekLabel={weekLabel}
      participants={participants.map((p) => ({ id: p.id, name: p.name }))}
      roster={participants.map((p) => {
        const pick = pickByParticipant.get(p.id);
        return {
          id: p.id,
          name: p.name,
          pick: pick
            ? { team: pick.pickedTeam, spread: pick.spreadAtPick, locked: pick.game.commenceTime <= now }
            : null,
        };
      })}
      games={games.map((g) => ({
        id: g.id,
        homeTeam: g.homeTeam,
        awayTeam: g.awayTeam,
        commenceTime: g.commenceTime.toISOString(),
        homeSpread: g.homeSpread,
        status: g.status,
        awayLogo: getTeamLogo(g.awayTeam),
        homeLogo: getTeamLogo(g.homeTeam),
        awayPickedBy: takenByTeam.get(`${g.id}:${g.awayTeam}`) ?? null,
        homePickedBy: takenByTeam.get(`${g.id}:${g.homeTeam}`) ?? null,
      }))}
      initialParticipant={currentParticipant ? { id: currentParticipant.id, name: currentParticipant.name } : null}
      initialPick={
        currentPick
          ? {
              gameId: currentPick.gameId,
              pickedTeam: currentPick.pickedTeam,
              spreadAtPick: currentPick.spreadAtPick,
            }
          : null
      }
    />
  );
}
