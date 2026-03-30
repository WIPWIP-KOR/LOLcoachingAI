// Riot API 리전 매핑
export const PLATFORM_TO_REGION: Record<string, string> = {
  kr: "asia",
  jp1: "asia",
  na1: "americas",
  br1: "americas",
  la1: "americas",
  la2: "americas",
  euw1: "europe",
  eun1: "europe",
  tr1: "europe",
  ru: "europe",
  oc1: "sea",
  sg2: "sea",
  tw2: "sea",
  vn2: "sea",
};

export const PLATFORM_LABELS: Record<string, string> = {
  kr: "한국",
  jp1: "일본",
  na1: "북미",
  br1: "브라질",
  la1: "라틴 아메리카 북부",
  la2: "라틴 아메리카 남부",
  euw1: "유럽 서부",
  eun1: "유럽 북동부",
  tr1: "터키",
  ru: "러시아",
  oc1: "오세아니아",
};

export const SUPPORTED_PLATFORMS = Object.keys(PLATFORM_LABELS);

export const QUEUE_TYPES: Record<number, string> = {
  420: "솔로랭크",
  440: "자유랭크",
  450: "무작위 총력전",
  400: "일반",
  700: "격전",
  1020: "원포올",
  1300: "넥서스 폭파",
  1900: "URF",
  830: "AI 대전 (입문)",
  840: "AI 대전 (초보)",
  850: "AI 대전 (중급)",
};

export const TIER_ORDER = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
  "DIAMOND",
  "MASTER",
  "GRANDMASTER",
  "CHALLENGER",
] as const;

export const TIER_COLORS: Record<string, string> = {
  IRON: "text-gray-400",
  BRONZE: "text-amber-700",
  SILVER: "text-gray-300",
  GOLD: "text-yellow-400",
  PLATINUM: "text-teal-400",
  EMERALD: "text-emerald-400",
  DIAMOND: "text-blue-400",
  MASTER: "text-purple-400",
  GRANDMASTER: "text-red-400",
  CHALLENGER: "text-yellow-300",
};

export const TIER_BG_COLORS: Record<string, string> = {
  IRON: "bg-gray-500/20",
  BRONZE: "bg-amber-700/20",
  SILVER: "bg-gray-400/20",
  GOLD: "bg-yellow-400/20",
  PLATINUM: "bg-teal-400/20",
  EMERALD: "bg-emerald-400/20",
  DIAMOND: "bg-blue-400/20",
  MASTER: "bg-purple-400/20",
  GRANDMASTER: "bg-red-400/20",
  CHALLENGER: "bg-yellow-300/20",
};

export const POSITION_LABELS: Record<string, string> = {
  TOP: "탑",
  JUNGLE: "정글",
  MIDDLE: "미드",
  BOTTOM: "원딜",
  UTILITY: "서포터",
  NONE: "없음",
};

// Data Dragon 최신 버전 (자동 업데이트 필요 시 API 호출)
export const DDRAGON_VERSION = "15.6.1";
export const DDRAGON_BASE = `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}`;
export const DDRAGON_IMG = `${DDRAGON_BASE}/img`;

// Riot API Rate Limits (Development Key)
export const RATE_LIMIT = {
  PER_SECOND: 20,
  PER_2_MINUTES: 100,
};

// Cache TTL (seconds)
export const CACHE_TTL = {
  SUMMONER: 60 * 5, // 5분
  RANK: 60 * 5,
  MATCH_LIST: 60 * 3,
  MATCH_DETAIL: 60 * 60 * 24, // 24시간 (완료된 게임은 변하지 않음)
  LIVE_GAME: 30, // 30초
  CHAMPION_STATS: 60 * 10,
  DDRAGON: 60 * 60 * 24, // 24시간
};
