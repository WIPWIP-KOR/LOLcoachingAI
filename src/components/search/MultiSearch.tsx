"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, X, ExternalLink, Loader2 } from "lucide-react";
import { SUPPORTED_PLATFORMS, PLATFORM_LABELS, TIER_COLORS } from "@/lib/riot/constants";
import { tierKr, formatPercent } from "@/lib/utils/format";
import { profileIconUrl, tierIconUrl } from "@/lib/riot/ddragon";
import type { SummonerProfile } from "@/lib/riot/types";

interface SearchEntry {
  input: string;
  status: "idle" | "loading" | "success" | "error";
  profile?: SummonerProfile;
  error?: string;
}

const MAX_PLAYERS = 5;

export function MultiSearch() {
  const [platform, setPlatform] = useState("kr");
  const [inputs, setInputs] = useState<string[]>(Array(MAX_PLAYERS).fill(""));
  const [results, setResults] = useState<SearchEntry[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  function parseInput(raw: string): { gameName: string; tagLine: string } | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const [name, tag = "KR1"] = trimmed.split("#");
    return { gameName: name.trim(), tagLine: tag.trim() };
  }

  async function handleSearch() {
    const validInputs = inputs.filter((i) => i.trim());
    if (!validInputs.length) return;

    setIsSearching(true);
    setResults(
      validInputs.map((input) => ({ input, status: "loading" as const }))
    );

    const promises = validInputs.map(async (input, idx) => {
      const parsed = parseInput(input);
      if (!parsed) return;

      try {
        const res = await fetch(
          `/api/summoner?gameName=${encodeURIComponent(parsed.gameName)}&tagLine=${encodeURIComponent(parsed.tagLine)}&platform=${platform}`
        );
        const data = await res.json();

        if (!res.ok) {
          setResults((prev) => {
            const next = [...prev];
            next[idx] = { input, status: "error", error: data.error };
            return next;
          });
        } else {
          setResults((prev) => {
            const next = [...prev];
            next[idx] = { input, status: "success", profile: data };
            return next;
          });
        }
      } catch {
        setResults((prev) => {
          const next = [...prev];
          next[idx] = { input, status: "error", error: "네트워크 오류" };
          return next;
        });
      }
    });

    await Promise.allSettled(promises);
    setIsSearching(false);
  }

  function clearInput(idx: number) {
    setInputs((prev) => {
      const next = [...prev];
      next[idx] = "";
      return next;
    });
  }

  function pasteAll(e: React.ClipboardAction) {
    // 멀티라인 붙여넣기 처리
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 입력 영역 */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="bg-[rgb(33_38_45)] border border-[rgb(48_54_61)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500"
          >
            {SUPPORTED_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </option>
            ))}
          </select>
          <p className="text-xs text-[rgb(139_148_158)]">닉네임#태그 형식으로 입력</p>
        </div>

        <div className="space-y-2">
          {inputs.map((val, idx) => (
            <div key={idx} className="relative">
              <input
                type="text"
                value={val}
                onChange={(e) => {
                  const next = [...inputs];
                  // 멀티라인 붙여넣기 지원
                  const lines = e.target.value.split("\n").filter(Boolean);
                  if (lines.length > 1) {
                    const newInputs = [...inputs];
                    lines.slice(0, MAX_PLAYERS).forEach((line, i) => {
                      newInputs[i] = line;
                    });
                    setInputs(newInputs);
                    return;
                  }
                  next[idx] = e.target.value;
                  setInputs(next);
                }}
                placeholder={`플레이어 ${idx + 1} 닉네임#태그`}
                className="w-full bg-[rgb(33_38_45)] border border-[rgb(48_54_61)] rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:border-brand-500 placeholder:text-[rgb(48_54_61)]"
              />
              {val && (
                <button
                  onClick={() => clearInput(idx)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[rgb(139_148_158)] hover:text-[rgb(230_237_243)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={handleSearch}
          disabled={isSearching || !inputs.some((i) => i.trim())}
          className="mt-4 w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
        >
          {isSearching ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          검색
        </button>
      </div>

      {/* 결과 */}
      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((entry, idx) => (
            <ResultRow key={idx} entry={entry} platform={platform} />
          ))}
        </div>
      )}
    </div>
  );
}

function ResultRow({ entry, platform }: { entry: SearchEntry; platform: string }) {
  if (entry.status === "loading") {
    return (
      <div className="card p-4 flex items-center gap-3">
        <Loader2 className="w-4 h-4 animate-spin text-[rgb(139_148_158)]" />
        <span className="text-sm text-[rgb(139_148_158)]">{entry.input} 검색 중...</span>
      </div>
    );
  }

  if (entry.status === "error") {
    return (
      <div className="card p-4 flex items-center gap-3">
        <X className="w-4 h-4 text-red-400" />
        <span className="text-sm">
          <span className="font-medium">{entry.input}</span>
          <span className="text-red-400 ml-2">{entry.error}</span>
        </span>
      </div>
    );
  }

  if (entry.status === "success" && entry.profile) {
    const p = entry.profile;
    const soloRank = p.rankEntries.find((e) => e.queueType === "RANKED_SOLO_5x5");
    const flexRank = p.rankEntries.find((e) => e.queueType === "RANKED_FLEX_SR");

    return (
      <div className="card p-4 flex items-center gap-4">
        {/* 아이콘 */}
        <div className="relative w-10 h-10 shrink-0">
          <div className="relative w-10 h-10 rounded-lg overflow-hidden">
            <Image
              src={profileIconUrl(p.profileIconId)}
              alt="icon"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
          <span className="absolute -bottom-1 -right-1 text-[9px] bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] px-1 rounded-full">
            {p.summonerLevel}
          </span>
        </div>

        {/* 이름 */}
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate">
            {p.gameName}
            <span className="text-[rgb(139_148_158)] ml-1">#{p.tagLine}</span>
          </div>
        </div>

        {/* 솔로랭크 */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {soloRank ? (
            <>
              <div className="relative w-7 h-7">
                <Image src={tierIconUrl(soloRank.tier)} alt={soloRank.tier} fill className="object-contain" unoptimized />
              </div>
              <div className="text-xs">
                <div className={`font-bold ${TIER_COLORS[soloRank.tier]}`}>
                  {tierKr(soloRank.tier, soloRank.rank)}
                </div>
                <div className="text-[rgb(139_148_158)]">{soloRank.leaguePoints} LP · {formatPercent(soloRank.winRate)}</div>
              </div>
            </>
          ) : (
            <span className="text-xs text-[rgb(139_148_158)]">솔로랭크 언랭</span>
          )}
        </div>

        {/* 자유랭크 */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {flexRank ? (
            <>
              <div className="relative w-7 h-7">
                <Image src={tierIconUrl(flexRank.tier)} alt={flexRank.tier} fill className="object-contain" unoptimized />
              </div>
              <div className="text-xs">
                <div className={`font-bold ${TIER_COLORS[flexRank.tier]}`}>
                  {tierKr(flexRank.tier, flexRank.rank)}
                </div>
                <div className="text-[rgb(139_148_158)]">{flexRank.leaguePoints} LP</div>
              </div>
            </>
          ) : (
            <span className="text-xs text-[rgb(139_148_158)]">자유랭크 언랭</span>
          )}
        </div>

        {/* 링크 */}
        <Link
          href={`/${platform}/summoners/${encodeURIComponent(p.gameName)}-${encodeURIComponent(p.tagLine)}`}
          className="shrink-0 p-2 text-[rgb(139_148_158)] hover:text-brand-400 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return null;
}
