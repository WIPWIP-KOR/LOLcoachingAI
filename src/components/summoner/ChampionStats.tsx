"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { championIconUrl, normalizeChampionName } from "@/lib/riot/ddragon";
import { formatPercent } from "@/lib/utils/format";
import type { MatchSummary } from "@/lib/riot/types";

interface Props {
  puuid: string;
  platform: string;
}

interface ChampStat {
  championName: string;
  games: number;
  wins: number;
  kills: number;
  deaths: number;
  assists: number;
}

async function fetchChampionStats(puuid: string, platform: string) {
  const res = await fetch(`/api/matches?puuid=${puuid}&platform=${platform}&count=50`);
  if (!res.ok) return [];
  const data = await res.json() as { matches: MatchSummary[] };

  const statsMap = new Map<string, ChampStat>();
  for (const match of data.matches) {
    const p = match.participant;
    const prev = statsMap.get(p.championName) ?? {
      championName: p.championName,
      games: 0,
      wins: 0,
      kills: 0,
      deaths: 0,
      assists: 0,
    };
    statsMap.set(p.championName, {
      ...prev,
      games: prev.games + 1,
      wins: prev.wins + (p.win ? 1 : 0),
      kills: prev.kills + p.kills,
      deaths: prev.deaths + p.deaths,
      assists: prev.assists + p.assists,
    });
  }

  return Array.from(statsMap.values())
    .sort((a, b) => b.games - a.games)
    .slice(0, 7);
}

export function ChampionStats({ puuid, platform }: Props) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["champion-stats", puuid, platform],
    queryFn: () => fetchChampionStats(puuid, platform),
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="card p-4">
        <p className="text-sm font-medium mb-3">챔피언 통계</p>
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 bg-[rgb(33_38_45)] rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats?.length) return null;

  return (
    <div className="card p-4">
      <p className="text-sm font-medium mb-3 text-[rgb(139_148_158)]">
        최근 50게임 챔피언 통계
      </p>
      <div className="space-y-2">
        {stats.map((s) => {
          const winRate = Math.round((s.wins / s.games) * 100);
          const deaths = s.deaths === 0 ? 1 : s.deaths;
          const kda = ((s.kills + s.assists) / deaths / s.games).toFixed(2);

          return (
            <div key={s.championName} className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0">
                <Image
                  src={championIconUrl(normalizeChampionName(s.championName))}
                  alt={s.championName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium">{s.championName}</span>
                  <span className={winRate >= 50 ? "text-blue-400" : "text-red-400"}>
                    {formatPercent(winRate)}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-[rgb(139_148_158)] mt-0.5">
                  <span>{s.games}게임</span>
                  <span>·</span>
                  <span>{kda} KDA</span>
                </div>
              </div>

              {/* 승률 바 */}
              <div className="w-16 h-1.5 bg-[rgb(33_38_45)] rounded-full overflow-hidden shrink-0">
                <div
                  className={`h-full rounded-full ${winRate >= 50 ? "bg-blue-500" : "bg-red-500"}`}
                  style={{ width: `${winRate}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
