import type { Metadata } from "next";
import { SearchHero } from "@/components/search/SearchHero";
import { FeaturedSection } from "@/components/search/FeaturedSection";

export const metadata: Metadata = {
  title: "LOL코치AI - 롤 전적검색 & AI 코칭 플랫폼",
};

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <SearchHero />
      <FeaturedSection />
    </div>
  );
}
