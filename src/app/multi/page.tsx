import type { Metadata } from "next";
import { MultiSearch } from "@/components/search/MultiSearch";

export const metadata: Metadata = {
  title: "멀티서치 - 5인 동시 전적검색",
  description: "5명의 닉네임을 한번에 검색해 팀원 전적을 빠르게 비교 분석하세요.",
};

export default function MultiSearchPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">멀티서치</h1>
        <p className="text-[rgb(139_148_158)] mt-1 text-sm">
          최대 5명의 닉네임을 한 줄씩 입력해 동시에 전적을 검색합니다.
        </p>
      </div>
      <MultiSearch />
    </div>
  );
}
