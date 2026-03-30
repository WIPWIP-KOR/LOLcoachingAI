import { NextRequest, NextResponse } from "next/server";
import { getSummonerProfile } from "@/lib/riot/client";
import { withCache, cacheKeys } from "@/lib/redis/cache";
import { CACHE_TTL, SUPPORTED_PLATFORMS } from "@/lib/riot/constants";
import { RiotNotFoundError, RiotForbiddenError, RiotRateLimitError } from "@/lib/riot/client";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const gameName = searchParams.get("gameName");
  const tagLine = searchParams.get("tagLine");
  const platform = searchParams.get("platform") ?? "kr";

  if (!gameName || !tagLine) {
    return NextResponse.json({ error: "gameName과 tagLine이 필요합니다." }, { status: 400 });
  }

  if (!SUPPORTED_PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: "지원하지 않는 플랫폼입니다." }, { status: 400 });
  }

  const cacheKey = cacheKeys.summoner(platform, gameName, tagLine);

  try {
    const profile = await withCache(
      cacheKey,
      CACHE_TTL.SUMMONER,
      () => getSummonerProfile(gameName, tagLine, platform)
    );

    return NextResponse.json(profile);
  } catch (e) {
    if (e instanceof RiotNotFoundError) {
      return NextResponse.json({ error: "소환사를 찾을 수 없습니다." }, { status: 404 });
    }
    if (e instanceof RiotForbiddenError) {
      return NextResponse.json({ error: "Riot API 키가 유효하지 않습니다." }, { status: 403 });
    }
    if (e instanceof RiotRateLimitError) {
      return NextResponse.json({ error: "요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." }, { status: 429 });
    }
    console.error("[API/summoner]", e);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
