import { prisma } from "@/lib/db";
import { fetchPlayoffGames, playoffSeasonYear } from "@/lib/espnPlayoff";
import { fetchOdds, extractHomeSpread, type OddsApiEvent } from "@/lib/oddsApi";
import { gradePick } from "@/lib/scoring";
import { resolveTeamKey } from "@/lib/teamNameLookup";

const DAY_MS = 24 * 60 * 60 * 1000;

export type PlayoffSyncResult = {
  seasonYear: number;
  gamesListed: number;
  matchupsSet: number;
  spreadsUpdated: number;
  gamesFinalized: number;
  picksGraded: number;
  oddsCalled: boolean;
};

/**
 * Brings the playoff bracket up to date:
 *  1. Upserts every CFP game ESPN lists for the season (teams, seeds, kickoff).
 *  2. Finalizes games ESPN reports as completed and grades their picks.
 *  3. Unless `withOdds` is false, pulls spreads from The Odds API for upcoming
 *     games whose matchup is set. That's one Odds API request, and it's skipped
 *     entirely when no upcoming game has both teams yet.
 */
export async function syncPlayoff({ withOdds }: { withOdds: boolean }): Promise<PlayoffSyncResult> {
  const seasonYear = playoffSeasonYear();
  const espnGames = await fetchPlayoffGames(seasonYear);

  let matchupsSet = 0;
  let gamesFinalized = 0;
  let picksGraded = 0;

  for (const g of espnGames) {
    const existing = await prisma.playoffGame.findUnique({ where: { espnEventId: g.espnEventId } });
    const teamsChanged =
      existing !== null && (existing.homeTeam !== g.homeTeam || existing.awayTeam !== g.awayTeam);
    if (g.homeTeam && g.awayTeam && (existing === null || teamsChanged)) matchupsSet++;

    const game = await prisma.playoffGame.upsert({
      where: { espnEventId: g.espnEventId },
      create: {
        espnEventId: g.espnEventId,
        seasonYear,
        round: g.round,
        label: g.label,
        homeTeam: g.homeTeam,
        awayTeam: g.awayTeam,
        homeSeed: g.homeSeed,
        awaySeed: g.awaySeed,
        commenceTime: g.commenceTime,
      },
      update: {
        round: g.round,
        label: g.label,
        homeTeam: g.homeTeam,
        awayTeam: g.awayTeam,
        homeSeed: g.homeSeed,
        awaySeed: g.awaySeed,
        commenceTime: g.commenceTime,
        lastSyncedAt: new Date(),
        // A line priced for a different matchup is meaningless.
        ...(teamsChanged ? { homeSpread: null, oddsEventId: null } : {}),
      },
      include: { picks: true },
    });

    if (
      g.completed &&
      game.status === "SCHEDULED" &&
      game.homeTeam &&
      g.homeScore !== null &&
      g.awayScore !== null
    ) {
      await prisma.playoffGame.update({
        where: { id: game.id },
        data: { status: "FINAL", homeScore: g.homeScore, awayScore: g.awayScore },
      });
      gamesFinalized++;

      for (const pick of game.picks) {
        const { result, coverMargin } = gradePick({
          pickedTeam: pick.pickedTeam,
          spreadAtPick: pick.spreadAtPick,
          homeTeam: game.homeTeam,
          homeScore: g.homeScore,
          awayScore: g.awayScore,
        });
        await prisma.playoffPick.update({ where: { id: pick.id }, data: { result, coverMargin } });
        picksGraded++;
      }
    }
  }

  let spreadsUpdated = 0;
  let oddsCalled = false;

  if (withOdds) {
    const upcoming = await prisma.playoffGame.findMany({
      where: {
        seasonYear,
        status: "SCHEDULED",
        homeTeam: { not: null },
        awayTeam: { not: null },
        commenceTime: { gt: new Date() },
      },
    });

    if (upcoming.length > 0) {
      const times = upcoming.map((g) => g.commenceTime.getTime());
      const events = await fetchOdds({
        commenceTimeFrom: new Date(Math.min(...times) - DAY_MS),
        commenceTimeTo: new Date(Math.max(...times) + DAY_MS),
      });
      oddsCalled = true;

      for (const game of upcoming) {
        const homeSpread = findHomeSpread(events, game.homeTeam!, game.awayTeam!, game.commenceTime);
        if (!homeSpread) continue;
        await prisma.playoffGame.update({
          where: { id: game.id },
          data: { homeSpread: homeSpread.spread, oddsEventId: homeSpread.eventId },
        });
        spreadsUpdated++;
      }
    }
  }

  return {
    seasonYear,
    gamesListed: espnGames.length,
    matchupsSet,
    spreadsUpdated,
    gamesFinalized,
    picksGraded,
    oddsCalled,
  };
}

/**
 * Finds the Odds API event for an ESPN matchup and returns the spread for ESPN's home
 * team. Playoff games are mostly at neutral sites, so the two feeds don't always agree
 * on which team is "home" — the sign is flipped when they don't.
 */
export function findHomeSpread(
  events: OddsApiEvent[],
  homeTeam: string,
  awayTeam: string,
  commenceTime: Date,
): { spread: number; eventId: string } | null {
  const homeKey = resolveTeamKey(homeTeam);
  const awayKey = resolveTeamKey(awayTeam);

  for (const event of events) {
    if (Math.abs(new Date(event.commence_time).getTime() - commenceTime.getTime()) > 2 * DAY_MS) continue;
    const eventHome = resolveTeamKey(event.home_team);
    const eventAway = resolveTeamKey(event.away_team);
    const sameOrder = eventHome === homeKey && eventAway === awayKey;
    const flipped = eventHome === awayKey && eventAway === homeKey;
    if (!sameOrder && !flipped) continue;

    const spread = extractHomeSpread(event);
    if (spread === null) return null;
    return { spread: sameOrder ? spread : -spread, eventId: event.id };
  }
  return null;
}
