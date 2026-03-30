"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Swords } from "lucide-react";
import { SUPPORTED_PLATFORMS, PLATFORM_LABELS } from "@/lib/riot/constants";

export function SearchHero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("kr");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const [name, tag = "KR1"] = trimmed.split("#");
    router.push(
      `/${platform}/summoners/${encodeURIComponent(name)}-${encodeURIComponent(tag)}`
    );
  }

  return (
    <section className="relative overflow-hidden">
      {/* 배경 그라데이션 */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-950/80 via-[rgb(13_17_23)] to-[rgb(13_17_23)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.15)_0%,_transparent_70%)]" />

      <div className="relative max-w-3xl mx-auto px-4 py-24 text-center">
        <div className="flex justify-center mb-6">
          <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20">
            <Swords className="w-12 h-12 text-brand-400" />
          </div>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-brand-300 to-brand-500 bg-clip-text text-transparent">
          LOL코치AI
        </h1>
        <p className="text-[rgb(139_148_158)] text-lg mb-10">
          전적검색부터 AI 리플레이 코칭까지 — 당신의 플레이를 분석합니다
        </p>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="sm:w-36 bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-brand-500"
          >
            {SUPPORTED_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </option>
            ))}
          </select>

          <div className="flex-1 relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="닉네임#KR1 또는 닉네임#태그"
              autoFocus
              className="w-full bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] rounded-xl px-5 py-3 pr-12 text-base focus:outline-none focus:border-brand-500 placeholder:text-[rgb(139_148_158)]"
            />
            <button
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 transition-colors"
            >
              <Search className="w-4 h-4 text-white" />
            </button>
          </div>
        </form>

        <p className="mt-4 text-xs text-[rgb(139_148_158)]">
          예시: 페이커#KR1, Faker#KR1, Hide on bush#KR1
        </p>
      </div>
    </section>
  );
}
