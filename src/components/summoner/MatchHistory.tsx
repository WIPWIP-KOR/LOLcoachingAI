"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MatchCard } from "@/components/match/MatchCard";
import { ReplayUpload } from "@/components/match/ReplayUpload";
import type { MatchSummary } from "@/lib/riot/types";
import { ChevronDown } from "lucide-react";

interface Props {
  puuid: string;
  platform: string;
}

const COUNT_OPTIONS = [20, 30, 50];
const QUEUE_FILTERS = [
  { label: "전체", value: 0 },
  { label: "솔로랭크", value: 420 },
  { label: "자유랭크", value: 440 },
  { label: "일반", value: 400 },
  { label: "무작위총력전", value: 450 },
];

export function MatchHistory({ puuid, platform }: Props) {
  const [count, setCount] = useState(20);
  const [queueFilter, setQueueFilter] = useState(0);
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<{ matches: MatchSummary[] }>({
    queryKey: ["matches", puuid, platform, count],
    queryFn: async () => {
      const res = await fetch(
        `/api/matches?puuid=${puuid}&platform=${platform}&count=${count}`
      );
      if (!res.ok) throw new Error("Failed to fetch matches");
      return res.json();
    },
    staleTime: 3 * 60 * 1000,
  });

  const matches = data?.matches ?? [];
  const filtered =
    queueFilter === 0
      ? matches
      : matches.filter((m) => m.queueId === queueFilter);

  // 요약 통계
  const stats = filtered.slice(0, 20).reduce(
    (acc, m) => {
      acc.total++;
      if (m.win) acc.wins++;
      acc.kills += m.participant.kills;
      acc.deaths += m.participant.deaths;
      acc.assists += m.participant.assists;
      return acc;
    },
    { total: 0, wins: 0, kills: 0, deaths: 0, assists: 0 }
  );

  const winRate = stats.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0;
  const avgKills = stats.total > 0 ? (stats.kills / stats.total).toFixed(1) : "0";
  const avgDeaths = stats.total > 0 ? (stats.deaths / stats.total).toFixed(1) : "0";
  const avgAssists = stats.total > 0 ? (stats.assists / stats.total).toFixed(1) : "0";

  return (
    <div className="flex flex-col gap-3">
      {/* 필터 & 요약 */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 큐 필터 */}
          <div className="flex gap-1.5 flex-wrap">
            {QUEUE_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setQueueFilter(f.value)}
                className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                  queueFilter === f.value
                    ? "bg-brand-500 text-white"
                    : "bg-[rgb(33_38_45)] text-[rgb(139_148_158)] hover:text-[rgb(230_237_243)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* 게임 수 선택 */}
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="text-xs bg-[rgb(33_38_45)] border border-[rgb(48_54_61)] rounded-lg px-2 py-1.5 focus:outline-none"
          >
            {COUNT_OPTIONS.map((c) => (
              <option key={c} value={c}>
                최근 {c}게임
              </option>
            ))}
          </select>
        </div>

        {/* 통계 요약 */}
        {stats.total > 0 && (
          <div className="mt-3 pt-3 border-t border-[rgb(48_54_61)] flex items-center gap-4 text-sm">
            <span className="text-[rgb(139_148_158)]">
              {stats.wins}승 {stats.total - stats.wins}패
            </span>
            <span className={winRate >= 50 ? "text-blue-400 font-bold" : "text-red-400 font-bold"}>
              {winRate}%
            </span>
            <span className="text-[rgb(139_148_158)]">
              평균 {avgKills}/{avgDeaths}/{avgAssists}
            </span>
          </div>
        )}
      </div>

      {/* 매치 목록 */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 card animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="card p-6 text-center text-[rgb(139_148_158)]">
          전적을 불러오는 데 실패했습니다.
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="card p-6 text-center text-[rgb(139_148_158)]">
          해당 큐 타입의 게임 기록이 없습니다.
        </div>
      )}

      {filtered.map((match) => (
        <div key={match.matchId}>
          <MatchCard
            match={match}
            onToggle={() =>
              setExpandedMatchId(
                expandedMatchId === match.matchId ? null : match.matchId
              )
            }
            isExpanded={expandedMatchId === match.matchId}
          />
          {expandedMatchId === match.matchId && (
            <ReplayUpload matchId={match.matchId} />
          )}
        </div>
      ))}

      {filtered.length > 0 && filtered.length < (queueFilter === 0 ? matches.length : filtered.length) && (
        <button
          onClick={() => setCount((c) => Math.min(c + 20, 50))}
          className="card p-3 text-center text-sm text-[rgb(139_148_158)] hover:text-brand-400 flex items-center justify-center gap-1 transition-colors"
        >
          <ChevronDown className="w-4 h-4" />
          더 보기
        </button>
      )}
    </div>
  );
}
