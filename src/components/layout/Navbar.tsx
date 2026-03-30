"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Swords, Users, Menu, X } from "lucide-react";
import { SUPPORTED_PLATFORMS, PLATFORM_LABELS } from "@/lib/riot/constants";
import { cn } from "@/lib/utils/cn";

export function Navbar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("kr");
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const [name, tag = "KR1"] = trimmed.split("#");
    router.push(`/${platform}/summoners/${encodeURIComponent(name)}-${encodeURIComponent(tag)}`);
    setQuery("");
  }

  return (
    <header className="sticky top-0 z-50 bg-[rgb(13_17_23)]/95 backdrop-blur border-b border-[rgb(48_54_61)]">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
        {/* 로고 */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Swords className="w-6 h-6 text-brand-400" />
          <span className="font-bold text-lg hidden sm:block">
            <span className="text-brand-400">LOL</span>코치AI
          </span>
        </Link>

        {/* 검색바 */}
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 max-w-xl">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] rounded-lg px-2 py-1.5 text-sm text-[rgb(230_237_243)] focus:outline-none focus:border-brand-500 shrink-0"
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
              placeholder="닉네임#KR1"
              className="w-full bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] rounded-lg px-4 py-1.5 pr-10 text-sm focus:outline-none focus:border-brand-500 placeholder:text-[rgb(139_148_158)]"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[rgb(139_148_158)] hover:text-brand-400 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* 네비 링크 */}
        <nav className="hidden md:flex items-center gap-4 text-sm">
          <Link
            href="/multi"
            className="flex items-center gap-1.5 text-[rgb(139_148_158)] hover:text-[rgb(230_237_243)] transition-colors"
          >
            <Users className="w-4 h-4" />
            멀티서치
          </Link>
        </nav>

        {/* 모바일 메뉴 */}
        <button
          className="md:hidden ml-auto text-[rgb(139_148_158)]"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* 모바일 드롭다운 */}
      {menuOpen && (
        <div className={cn("md:hidden border-t border-[rgb(48_54_61)] bg-[rgb(13_17_23)]")}>
          <nav className="px-4 py-3 flex flex-col gap-3 text-sm">
            <Link
              href="/multi"
              className="flex items-center gap-1.5 text-[rgb(139_148_158)]"
              onClick={() => setMenuOpen(false)}
            >
              <Users className="w-4 h-4" />
              멀티서치
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
