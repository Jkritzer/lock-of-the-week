import { getStandings } from "@/lib/leaderboard";
import StandingsTable from "@/components/StandingsTable";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const standings = await getStandings();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Season Leaderboard</h1>
      <p className="mt-1 mb-6 text-sm text-zinc-500 dark:text-zinc-400">Record, then cover margin as the tiebreaker.</p>
      <StandingsTable
        standings={standings}
        emptyMessage="No graded picks yet — check back after this week's games finish."
      />
    </div>
  );
}
