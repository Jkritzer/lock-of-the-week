/**
 * Reads the College Football Playoff schedule from ESPN's public scoreboard.
 *
 * ESPN lists every CFP game for a season well before Selection Sunday, with
 * both teams as "TBD" (team id -1/-2). Once the committee sets the bracket the
 * first-round and quarterfinal games get real teams and seeds (`curatedRank`,
 * which ESPN sets to the CFP seed for postseason games); later rounds fill in
 * as winners advance. Final scores show up here too, so grading playoff games
 * doesn't spend any Odds API quota.
 */

const SCOREBOARD_URL = "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard";

export type PlayoffRoundKey = "FIRST_ROUND" | "QUARTERFINAL" | "SEMIFINAL" | "CHAMPIONSHIP";

export type EspnPlayoffGame = {
  espnEventId: string;
  round: PlayoffRoundKey;
  label: string;
  commenceTime: Date;
  homeTeam: string | null;
  awayTeam: string | null;
  homeSeed: number | null;
  awaySeed: number | null;
  completed: boolean;
  homeScore: number | null;
  awayScore: number | null;
};

type EspnCompetitor = {
  homeAway: "home" | "away";
  team?: { id?: string; displayName?: string };
  curatedRank?: { current?: number };
  score?: string;
};

type EspnEvent = {
  id: string;
  date: string;
  competitions: {
    notes?: { headline?: string }[];
    competitors: EspnCompetitor[];
    status: { type: { completed: boolean; name: string } };
  }[];
};

/** The football season a date belongs to: CFP games in January count toward the previous year's season. */
export function playoffSeasonYear(date: Date = new Date()): number {
  return date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
}

export async function fetchPlayoffGames(seasonYear: number): Promise<EspnPlayoffGame[]> {
  const url = new URL(SCOREBOARD_URL);
  url.searchParams.set("seasontype", "3");
  url.searchParams.set("dates", String(seasonYear));
  url.searchParams.set("limit", "300");

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`ESPN scoreboard request failed: ${res.status} ${await res.text()}`);
  }
  const data: { events?: EspnEvent[] } = await res.json();

  const games: EspnPlayoffGame[] = [];
  for (const event of data.events ?? []) {
    const competition = event.competitions[0];
    if (!competition) continue;
    const headline = competition.notes?.find((n) => n.headline?.includes("College Football Playoff"))?.headline;
    if (!headline) continue;
    const round = roundFromHeadline(headline);
    if (!round) continue;

    const home = competition.competitors.find((c) => c.homeAway === "home");
    const away = competition.competitors.find((c) => c.homeAway === "away");
    const completed = competition.status.type.completed;

    games.push({
      espnEventId: event.id,
      round,
      label: shortLabel(headline),
      commenceTime: new Date(event.date),
      homeTeam: teamName(home),
      awayTeam: teamName(away),
      homeSeed: seed(home),
      awaySeed: seed(away),
      completed,
      homeScore: completed ? score(home) : null,
      awayScore: completed ? score(away) : null,
    });
  }
  return games;
}

function roundFromHeadline(headline: string): PlayoffRoundKey | null {
  if (headline.includes("First Round")) return "FIRST_ROUND";
  if (headline.includes("Quarterfinal")) return "QUARTERFINAL";
  if (headline.includes("Semifinal")) return "SEMIFINAL";
  if (headline.includes("National Championship")) return "CHAMPIONSHIP";
  return null;
}

/**
 * "College Football Playoff Quarterfinal at the Rose Bowl Presented by Prudential" → "Quarterfinal · Rose Bowl".
 * Sponsor names are dropped to keep cards short.
 */
function shortLabel(headline: string): string {
  const rest = headline.replace("College Football Playoff", "").trim();
  const [roundPart, bowlPart] = rest.split(/\s+at the\s+/);
  const round = roundPart.replace(/\s*Presented by.*$/, "").replace(/\s*Game$/, "").trim();
  if (!bowlPart) return round;
  const bowl = bowlPart
    .replace(/\s*Presented by.*$/, "")
    .replace(/^(Goodyear|Capital One|Allstate|Vrbo|Chick-fil-A)\s+/, "")
    .replace(/\s+Classic$/, "")
    .trim();
  return `${round} · ${bowl}`;
}

function teamName(c: EspnCompetitor | undefined): string | null {
  const id = c?.team?.id;
  const name = c?.team?.displayName;
  if (!name || !id || id.startsWith("-") || name === "TBD") return null;
  return name;
}

function seed(c: EspnCompetitor | undefined): number | null {
  const rank = c?.curatedRank?.current;
  return rank && rank >= 1 && rank <= 25 ? rank : null;
}

function score(c: EspnCompetitor | undefined): number | null {
  if (c?.score === undefined || c.score === "") return null;
  const n = Number(c.score);
  return Number.isFinite(n) ? n : null;
}
