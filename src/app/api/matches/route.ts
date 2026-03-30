import { NextRequest, NextResponse } from "next/server";
import { getMatchSummaries } from "@/lib/riot/client";
import { withCache, cacheKeys } from "@/lib/redis/cache";
import { CACHE_TTL } from "@/lib/riot/constants";
import { RiotNotFoundError, RiotForbiddenError, RiotRateLimitError } from "@/lib/riot/client";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const puuid = searchParams.get("puuid");
  const platform = searchParams.get("platform") ?? "kr";
  const count = Math.min(Number(searchParams.get("count") ?? 20), 50);

  if (!puuid) {
    return NextResponse.json({ error: "puuid가 필요합니다." }, { status: 400 });
  }

  const cacheKey = cacheKeys.matchList(puuid, platform, count);

  try {
    const matches = await withCache(
      cacheKey,
      CACHE_TTL.MATCH_LIST,
      () => getMatchSummaries(puuid, platform, count)
    );

    return NextResponse.json({ matches });
  } catch (e) {
    if (e instanceof RiotNotFoundError) {
      return NextResponse.json({ matches: [] });
    }
    if (e instanceof RiotForbiddenError) {
      return NextResponse.json({ error: "Riot API 키가 유효하지 않습니다." }, { status: 403 });
    }
    if (e instanceof RiotRateLimitError) {
      return NextResponse.json({ error: "요청 한도를 초과했습니다." }, { status: 429 });
    }
    console.error("[API/matches]", e);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
