import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "LOL코치AI - 롤 전적검색 & AI 코칭",
    template: "%s | LOL코치AI",
  },
  description:
    "롤 전적검색, AI 리플레이 분석, 코칭 피드백을 제공하는 LoL 분석 플랫폼. 챔피언 통계, 랭크 정보, 실시간 인게임 정보를 확인하세요.",
  keywords: ["롤 전적검색", "리그오브레전드", "LOL 코칭", "롤 분석", "AI 코칭"],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: "LOL코치AI",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          as="style"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          <Navbar />
          <main className="min-h-[calc(100vh-64px)]">{children}</main>
          <footer className="border-t border-[rgb(48_54_61)] py-8 mt-16">
            <div className="max-w-7xl mx-auto px-4 text-center text-sm text-[rgb(139_148_158)]">
              <p>LOL코치AI는 Riot Games와 공식적으로 제휴된 서비스가 아닙니다.</p>
              <p className="mt-1">
                LOL코치AI isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the
                views or opinions of Riot Games or anyone officially involved in producing
                or managing League of Legends.
              </p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
