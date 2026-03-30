"use client";

import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  championIconUrl,
  itemIconUrl,
  spellIconUrl,
  normalizeChampionName,
} from "@/lib/riot/ddragon";
import { formatDuration, timeAgo, formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { MatchSummary } from "@/lib/riot/types";
import { POSITION_LABELS } from "@/lib/riot/constants";

interface Props {
  match: MatchSummary;
  onToggle: () => void;
  isExpanded: boolean;
}

export function MatchCard({ match, onToggle, isExpanded }: Props) {
  const p = match.participant;
  const isWin = match.win;

  return (
    <div
      className={cn(
        "card overflow-hidden transition-colors",
        isWin
          ? "border-blue-500/30 hover:border-blue-500/50"
          : "border-red-500/30 hover:border-red-500/50"
      )}
    >
      {/* 좌측 컬러 바 */}
      <div className="flex">
        <div className={cn("w-1 shrink-0", isWin ? "bg-blue-500" : "bg-red-500")} />

        <div className="flex-1 p-3 sm:p-4">
          <div className="flex items-center gap-3 sm:gap-4">
            {/* 챔피언 아이콘 */}
            <div className="relative w-12 h-12 shrink-0">
              <div className="relative w-12 h-12 rounded-xl overflow-hidden">
                <Image
                  src={championIconUrl(normalizeChampionName(p.championName))}
                  alt={p.championName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <span className="absolute -bottom-1 -right-1 bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] text-[10px] px-1 rounded font-medium">
                {p.championLevel}
              </span>
            </div>

            {/* 소환사 주문 & 룬 */}
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex gap-0.5">
                <div className="relative w-5 h-5 rounded overflow-hidden">
                  <Image src={spellIconUrl(p.spell1Id)} alt="spell1" fill className="object-cover" unoptimized />
                </div>
                <div className="relative w-5 h-5 rounded overflow-hidden">
                  <Image src={spellIconUrl(p.spell2Id)} alt="spell2" fill className="object-cover" unoptimized />
                </div>
              </div>
              <div className="flex gap-0.5">
                {p.perkKeystone > 0 && (
                  <div className="w-5 h-5 rounded-full bg-[rgb(33_38_45)] overflow-hidden">
                    <Image
                      src={`https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/styles/${p.perkKeystone}.png`}
                      alt="keystone"
                      width={20}
                      height={20}
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>
            </div>

            {/* KDA & 통계 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn("text-sm font-bold", isWin ? "text-blue-400" : "text-red-400")}>
                  {isWin ? "승리" : "패배"}
                </span>
                <span className="text-xs text-[rgb(139_148_158)]">{match.queueName}</span>
                <span className="text-xs text-[rgb(139_148_158)]">
                  {POSITION_LABELS[p.teamPosition] ?? ""}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-base font-bold">{p.kdaString}</span>
                <span className="text-xs text-[rgb(139_148_158)]">
                  ({p.kda === Infinity ? "Perfect" : p.kda} KDA)
                </span>
              </div>

              <div className="flex items-center gap-3 mt-1 text-xs text-[rgb(139_148_158)] flex-wrap">
                <span>CS {p.totalCS} ({p.csPerMinute}/분)</span>
                <span>킬관여 {p.killParticipation}%</span>
                <span>{formatNumber(p.totalDamageDealtToChampions)} 딜</span>
              </div>
            </div>

            {/* 아이템 */}
            <div className="hidden sm:flex items-center gap-0.5 shrink-0">
              {p.items.map((itemId, idx) => (
                <div
                  key={idx}
                  className="relative w-7 h-7 rounded bg-[rgb(33_38_45)] overflow-hidden"
                >
                  {itemId > 0 && (
                    <Image
                      src={itemIconUrl(itemId)}
                      alt={`item${idx}`}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  )}
                </div>
              ))}
            </div>

            {/* 시간 & 버튼 */}
            <div className="flex flex-col items-end gap-1 shrink-0 text-xs text-[rgb(139_148_158)]">
              <span>{formatDuration(match.gameDuration)}</span>
              <span>{timeAgo(match.gameStartTimestamp)}</span>
              <button
                onClick={onToggle}
                className="mt-1 p-1 hover:text-brand-400 transition-colors"
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
