import { getPlayoffSeasonYear, getPlayoffStandings } from "@/lib/playoff";
import StandingsTable from "@/components/StandingsTable";

export const dynamic = "force-dynamic";

export default async function PlayoffLeaderboardPage() {
  const seasonYear = await getPlayoffSeasonYear();
  const standings = await getPlayoffStandings(seasonYear);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Playoff Leaderboard</h1>
      <p className="mt-1 mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        {seasonYear} CFP only — separate from the Lock of the Week standings. Record, then cover margin.
      </p>
      <StandingsTable
        standings={standings}
        emptyMessage="No graded playoff picks yet — check back after the first round."
      />
    </div>
  );
}
