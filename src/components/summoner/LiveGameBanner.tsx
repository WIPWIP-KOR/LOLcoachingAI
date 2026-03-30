"use client";

import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import type { RiotLiveGame } from "@/lib/riot/types";

interface Props {
  puuid: string;
  platform: string;
}

export function LiveGameBanner({ puuid, platform }: Props) {
  const { data } = useQuery<{ liveGame: RiotLiveGame | null }>({
    queryKey: ["live-game", puuid, platform],
    queryFn: async () => {
      const res = await fetch(`/api/live-game?puuid=${puuid}&platform=${platform}`);
      return res.json();
    },
    refetchInterval: 30000,
  });

  if (!data?.liveGame) return null;

  const game = data.liveGame;
  const gameMin = Math.floor(game.gameLength / 60);

  const QUEUE_NAMES: Record<number, string> = {
    420: "솔로랭크",
    440: "자유랭크",
    450: "무작위 총력전",
    400: "일반",
  };

  return (
    <div className="mt-4 card border-green-500/40 bg-green-500/5 p-3 flex items-center gap-3">
      <span className="flex items-center gap-1.5 text-green-400 text-sm font-medium">
        <Radio className="w-4 h-4 animate-pulse" />
        인게임 중
      </span>
      <span className="text-[rgb(139_148_158)] text-sm">
        {QUEUE_NAMES[game.gameQueueConfigId] ?? game.gameMode}
      </span>
      <span className="text-[rgb(139_148_158)] text-sm">
        {gameMin}분 경과
      </span>
    </div>
  );
}
