import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cronAuth";
import { syncPlayoff } from "@/lib/playoffSync";

/**
 * Syncs the CFP bracket from ESPN, grades finished playoff games, and (unless
 * called with `?odds=0`) refreshes playoff spreads from The Odds API.
 */
export async function GET(req: Request) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const withOdds = new URL(req.url).searchParams.get("odds") !== "0";
  const result = await syncPlayoff({ withOdds });
  return NextResponse.json(result);
}
