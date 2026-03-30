import Image from "next/image";
import { Flame, Zap, TrendingUp } from "lucide-react";
import { tierIconUrl } from "@/lib/riot/ddragon";
import { tierKr, queueKr, formatPercent } from "@/lib/utils/format";
import { TIER_COLORS, TIER_BG_COLORS } from "@/lib/riot/constants";
import type { LeagueEntry } from "@/lib/riot/types";
import { cn } from "@/lib/utils/cn";

interface Props {
  rankEntries: LeagueEntry[];
}

const QUEUE_ORDER = ["RANKED_SOLO_5x5", "RANKED_FLEX_SR"];

export function RankCards({ rankEntries }: Props) {
  const ranked = QUEUE_ORDER.map((qt) => ({
    queueType: qt,
    entry: rankEntries.find((e) => e.queueType === qt) ?? null,
  }));

  return (
    <div className="flex flex-col gap-3">
      {ranked.map(({ queueType, entry }) => (
        <div key={queueType} className="card p-4">
          <p className="text-xs text-[rgb(139_148_158)] mb-3 font-medium">
            {queueKr(queueType)}
          </p>

          {entry ? (
            <div className="flex items-center gap-3">
              <div className="relative w-16 h-16 shrink-0">
                <Image
                  src={tierIconUrl(entry.tier)}
                  alt={entry.tier}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className={cn("text-lg font-bold", TIER_COLORS[entry.tier])}>
                  {tierKr(entry.tier, entry.rank)}
                </div>
                <div className="text-sm font-medium text-[rgb(230_237_243)]">
                  {entry.leaguePoints} LP
                </div>
                <div className="text-xs text-[rgb(139_148_158)] mt-1">
                  {entry.wins}승 {entry.losses}패{" "}
                  <span
                    className={
                      entry.winRate >= 50 ? "text-blue-400" : "text-red-400"
                    }
                  >
                    {formatPercent(entry.winRate)}
                  </span>
                </div>
              </div>

              {/* 배지들 */}
              <div className="flex flex-col gap-1">
                {entry.hotStreak && (
                  <span
                    className="flex items-center gap-0.5 text-[10px] text-orange-400 bg-orange-400/10 px-1.5 py-0.5 rounded"
                    title="연승 중"
                  >
                    <Flame className="w-3 h-3" />
                    연승
                  </span>
                )}
                {entry.veteran && (
                  <span className="flex items-center gap-0.5 text-[10px] text-yellow-400 bg-yellow-400/10 px-1.5 py-0.5 rounded">
                    <Zap className="w-3 h-3" />
                    베테랑
                  </span>
                )}
                {entry.freshBlood && (
                  <span className="flex items-center gap-0.5 text-[10px] text-green-400 bg-green-400/10 px-1.5 py-0.5 rounded">
                    <TrendingUp className="w-3 h-3" />
                    신규
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-lg bg-[rgb(33_38_45)] flex items-center justify-center shrink-0">
                <span className="text-[rgb(139_148_158)] text-xs">언랭</span>
              </div>
              <div>
                <p className="text-sm font-medium text-[rgb(139_148_158)]">배치 미완료</p>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
