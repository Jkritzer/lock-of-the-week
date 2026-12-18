"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import NamePicker from "@/components/NamePicker";

type Participant = { id: string; name: string };
type Result = "PENDING" | "WIN" | "LOSS" | "PUSH";

export type PlayoffBoardGame = {
  id: string;
  label: string;
  commenceTime: string;
  status: "SCHEDULED" | "FINAL" | "CANCELLED";
  homeTeam: string | null;
  awayTeam: string | null;
  homeSeed: number | null;
  awaySeed: number | null;
  homeLogo: string | null;
  awayLogo: string | null;
  homeSpread: number | null;
  homeScore: number | null;
  awayScore: number | null;
  myPick: { team: string; spread: number; result: Result; coverMargin: number | null } | null;
  pickCount: number;
  // Everyone's picks — only sent once the game has kicked off, so nobody can copy.
  revealedPicks: { name: string; team: string; spread: number; result: Result }[] | null;
};

export type PlayoffBoardRound = { key: string; label: string; games: PlayoffBoardGame[] };

export default function PlayoffBoard({
  title,
  participants,
  initialParticipant,
  rounds,
  children,
}: {
  title: string;
  participants: Participant[];
  initialParticipant: Participant | null;
  rounds: PlayoffBoardRound[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!initialParticipant) {
    return (
      <>
        <NamePicker title={title} participants={participants} />
        {children && <div className="mx-auto max-w-2xl px-4 pb-8">{children}</div>}
      </>
    );
  }

  function submitPick(gameId: string, pickedTeam: string) {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/playoff/picks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, pickedTeam }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't submit that pick.");
        return;
      }
      router.refresh();
    });
  }

  function switchPerson() {
    startTransition(async () => {
      await fetch("/api/identity", { method: "DELETE" });
      router.refresh();
    });
  }

  const now = new Date();
  const allGames = rounds.flatMap((r) => r.games);
  const openGames = allGames.filter(
    (g) => g.homeTeam && g.awayTeam && g.homeSpread !== null && new Date(g.commenceTime) > now,
  );
  const unpicked = openGames.filter((g) => g.myPick === null).length;
  const bracketSet = allGames.some((g) => g.homeTeam && g.awayTeam);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Picking as{" "}
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">{initialParticipant.name}</span>
          </p>
        </div>
        <button
          onClick={switchPerson}
          disabled={isPending}
          className="shrink-0 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-900 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
        >
          Not you?
        </button>
      </div>

      {children}

      {allGames.length === 0 && (
        <p className="text-zinc-500 dark:text-zinc-400">The playoff schedule hasn&apos;t loaded yet — check back soon.</p>
      )}

      {allGames.length > 0 && !bracketSet && (
        <div className="mb-6 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Matchups fill in automatically once the committee sets the bracket. Spreads follow as soon as the
          books post them.
        </div>
      )}

      {openGames.length > 0 && (
        <div
          className={[
            "mb-6 rounded-2xl border px-4 py-3 text-sm",
            unpicked > 0
              ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
              : "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200",
          ].join(" ")}
        >
          {unpicked > 0
            ? `${unpicked} open ${unpicked === 1 ? "game" : "games"} still need${unpicked === 1 ? "s" : ""} your pick.`
            : "You're picked on every open game. You can change any pick until that game kicks off."}
        </div>
      )}

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-8">
        {rounds.map((round) => (
          <section key={round.key}>
            <h2 className="font-display mb-3 text-lg font-semibold text-zinc-700 dark:text-zinc-300">{round.label}</h2>
            <div className="flex flex-col gap-3">
              {round.games.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  totalParticipants={participants.length}
                  disabled={isPending}
                  onPick={(team) => submitPick(game.id, team)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function GameCard({
  game,
  totalParticipants,
  disabled,
  onPick,
}: {
  game: PlayoffBoardGame;
  totalParticipants: number;
  disabled: boolean;
  onPick: (team: string) => void;
}) {
  const started = new Date(game.commenceTime) <= new Date();
  const final = game.status === "FINAL";
  const tbd = !game.homeTeam || !game.awayTeam;
  const noSpread = game.homeSpread === null;
  const canPick = !tbd && !noSpread && !started && !disabled;

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-500">
        <span className="min-w-0 truncate">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">{game.label}</span>
          {" · "}
          {new Date(game.commenceTime).toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </span>
        <span className="shrink-0 font-medium">
          {final ? (
            <span className="text-zinc-700 dark:text-zinc-300">Final</span>
          ) : started ? (
            <span className="text-zinc-400 dark:text-zinc-600">Kicked off</span>
          ) : tbd ? (
            <span className="text-zinc-400 dark:text-zinc-600">TBD</span>
          ) : noSpread ? (
            <span className="text-amber-600 dark:text-amber-500">No spread yet</span>
          ) : null}
        </span>
      </div>

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        <TeamRow
          team={game.awayTeam}
          seed={game.awaySeed}
          logo={game.awayLogo}
          spread={game.homeSpread === null ? null : -game.homeSpread}
          score={final ? game.awayScore : null}
          selected={game.myPick?.team === game.awayTeam && game.awayTeam !== null}
          disabled={!canPick}
          onClick={() => game.awayTeam && onPick(game.awayTeam)}
        />
        <TeamRow
          team={game.homeTeam}
          seed={game.homeSeed}
          logo={game.homeLogo}
          spread={game.homeSpread}
          score={final ? game.homeScore : null}
          selected={game.myPick?.team === game.homeTeam && game.homeTeam !== null}
          disabled={!canPick}
          onClick={() => game.homeTeam && onPick(game.homeTeam)}
        />
      </div>

      {!tbd && (
        <div className="border-t border-zinc-100 px-4 py-2.5 text-xs dark:border-zinc-800">
          {game.myPick && (
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">
                Your pick:{" "}
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {game.myPick.team} {formatSpread(game.myPick.spread)}
                </span>
              </span>
              <ResultBadge result={game.myPick.result} coverMargin={game.myPick.coverMargin} />
            </div>
          )}
          {game.revealedPicks ? (
            <RevealedPicks game={game} />
          ) : (
            <span className="text-zinc-400 dark:text-zinc-600">
              {game.pickCount} of {totalParticipants} picked · everyone&apos;s picks show at kickoff
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function RevealedPicks({ game }: { game: PlayoffBoardGame }) {
  const picks = game.revealedPicks ?? [];
  if (picks.length === 0) return <span className="text-zinc-400 dark:text-zinc-600">Nobody picked this one.</span>;

  return (
    <div className="flex flex-col gap-1">
      {[game.awayTeam, game.homeTeam].map((team) => {
        const onSide = picks.filter((p) => p.team === team);
        if (onSide.length === 0 || !team) return null;
        return (
          <div key={team} className="flex flex-wrap items-center gap-1.5">
            <span className="text-zinc-500 dark:text-zinc-400">{team}:</span>
            {onSide.map((p) => (
              <span
                key={p.name}
                className={["rounded-full px-2 py-0.5 font-medium", resultChipStyle(p.result)].join(" ")}
                title={`${p.team} ${formatSpread(p.spread)}`}
              >
                {p.name} {formatSpread(p.spread)}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function TeamRow({
  team,
  seed,
  logo,
  spread,
  score,
  selected,
  disabled,
  onClick,
}: {
  team: string | null;
  seed: number | null;
  logo: string | null;
  spread: number | null;
  score: number | null;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors disabled:cursor-not-allowed",
        selected
          ? "bg-blue-50 dark:bg-blue-500/10"
          : "hover:bg-zinc-50 disabled:hover:bg-transparent dark:hover:bg-zinc-800/60",
      ].join(" ")}
    >
      <span className="w-5 shrink-0 text-right text-xs font-semibold text-zinc-400 tabular-nums dark:text-zinc-600">
        {seed ?? ""}
      </span>
      <TeamLogo src={logo} alt={team ?? "TBD"} muted={disabled && !selected} />
      <div
        className={[
          "min-w-0 flex-1 truncate text-sm font-medium",
          selected
            ? "text-blue-700 dark:text-blue-300"
            : team === null
              ? "text-zinc-400 italic dark:text-zinc-600"
              : disabled
                ? "text-zinc-500 dark:text-zinc-500"
                : "text-zinc-900 dark:text-zinc-100",
        ].join(" ")}
      >
        {team ?? "TBD"}
      </div>
      {score !== null && (
        <div className="shrink-0 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">{score}</div>
      )}
      <div
        className={[
          "w-12 shrink-0 text-right text-sm font-semibold tabular-nums",
          selected ? "text-blue-700 dark:text-blue-300" : "text-zinc-500 dark:text-zinc-500",
        ].join(" ")}
      >
        {team === null || spread === null ? "—" : formatSpread(spread)}
      </div>
    </button>
  );
}

function TeamLogo({ src, alt, muted }: { src: string | null; alt: string; muted: boolean }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <div className="h-8 w-8 shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800" />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={32}
      height={32}
      className={["h-8 w-8 shrink-0 object-contain", muted ? "opacity-60" : ""].join(" ")}
      onError={() => setFailed(true)}
    />
  );
}

function ResultBadge({ result, coverMargin }: { result: Result; coverMargin: number | null }) {
  if (result === "PENDING") return null;
  const margin = coverMargin !== null ? ` (${coverMargin > 0 ? "+" : ""}${coverMargin.toFixed(1)})` : "";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold tabular-nums ${resultChipStyle(result)}`}>
      {result}
      {margin}
    </span>
  );
}

function resultChipStyle(result: Result): string {
  switch (result) {
    case "WIN":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
    case "LOSS":
      return "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400";
    default:
      return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400";
  }
}

function formatSpread(spread: number): string {
  if (spread === 0) return "PK";
  return spread > 0 ? `+${spread}` : `${spread}`;
}
