import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSummonerProfile } from "@/lib/riot/client";
import { SUPPORTED_PLATFORMS } from "@/lib/riot/constants";
import { RiotNotFoundError } from "@/lib/riot/client";
import { SummonerHeader } from "@/components/summoner/SummonerHeader";
import { RankCards } from "@/components/summoner/RankCards";
import { MatchHistory } from "@/components/summoner/MatchHistory";
import { ChampionStats } from "@/components/summoner/ChampionStats";
import { LiveGameBanner } from "@/components/summoner/LiveGameBanner";

interface Props {
  params: Promise<{ region: string; summonerName: string }>;
}

function parseSummonerParam(raw: string): { gameName: string; tagLine: string } {
  const decoded = decodeURIComponent(raw);
  // "닉네임-태그" 또는 "닉네임#태그" 형식 지원
  const hashIdx = decoded.lastIndexOf("#");
  const dashIdx = decoded.lastIndexOf("-");

  if (hashIdx > 0) {
    return { gameName: decoded.slice(0, hashIdx), tagLine: decoded.slice(hashIdx + 1) };
  }
  if (dashIdx > 0) {
    return { gameName: decoded.slice(0, dashIdx), tagLine: decoded.slice(dashIdx + 1) };
  }
  return { gameName: decoded, tagLine: "KR1" };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region, summonerName } = await params;
  const { gameName, tagLine } = parseSummonerParam(summonerName);
  return {
    title: `${gameName}#${tagLine} 전적 - ${region.toUpperCase()}`,
    description: `${gameName}#${tagLine} 소환사의 롤 전적, 랭크, 챔피언 통계를 확인하세요.`,
  };
}

export default async function SummonerPage({ params }: Props) {
  const { region, summonerName } = await params;

  if (!SUPPORTED_PLATFORMS.includes(region)) {
    notFound();
  }

  const { gameName, tagLine } = parseSummonerParam(summonerName);

  let profile;
  try {
    profile = await getSummonerProfile(gameName, tagLine, region);
  } catch (e) {
    if (e instanceof RiotNotFoundError) {
      return (
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-3">소환사를 찾을 수 없습니다</h1>
          <p className="text-[rgb(139_148_158)]">
            <strong>{gameName}#{tagLine}</strong> 소환사를 {region.toUpperCase()} 서버에서 찾을 수 없습니다.
          </p>
          <p className="text-sm text-[rgb(139_148_158)] mt-2">닉네임과 태그를 다시 확인해주세요.</p>
        </div>
      );
    }
    throw e;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <SummonerHeader profile={profile} />
      <LiveGameBanner puuid={profile.puuid} platform={region} />

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        {/* 왼쪽 사이드바 */}
        <aside className="flex flex-col gap-4">
          <RankCards rankEntries={profile.rankEntries} />
          <ChampionStats puuid={profile.puuid} platform={region} />
        </aside>

        {/* 오른쪽 매치 히스토리 */}
        <section>
          <MatchHistory puuid={profile.puuid} platform={region} />
        </section>
      </div>
    </div>
  );
}
