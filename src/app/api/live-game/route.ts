import { NextRequest, NextResponse } from "next/server";
import { getLiveGame } from "@/lib/riot/client";
import { withCache, cacheKeys } from "@/lib/redis/cache";
import { CACHE_TTL } from "@/lib/riot/constants";
import { RiotForbiddenError, RiotRateLimitError } from "@/lib/riot/client";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const puuid = searchParams.get("puuid");
  const platform = searchParams.get("platform") ?? "kr";

  if (!puuid) {
    return NextResponse.json({ error: "puuid가 필요합니다." }, { status: 400 });
  }

  const cacheKey = cacheKeys.liveGame(puuid, platform);

  try {
    const liveGame = await withCache(
      cacheKey,
      CACHE_TTL.LIVE_GAME,
      () => getLiveGame(puuid, platform)
    );

    return NextResponse.json({ liveGame });
  } catch (e) {
    if (e instanceof RiotForbiddenError) {
      return NextResponse.json({ error: "Riot API 키가 유효하지 않습니다." }, { status: 403 });
    }
    if (e instanceof RiotRateLimitError) {
      return NextResponse.json({ error: "요청 한도를 초과했습니다." }, { status: 429 });
    }
    console.error("[API/live-game]", e);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
