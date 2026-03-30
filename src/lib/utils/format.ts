// 게임 시간 포맷 (초 → MM:SS)
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}분 ${s.toString().padStart(2, "0")}초`;
}

// 타임스탬프 → 상대 시간
export function timeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return "방금 전";
  if (mins < 60) return `${mins}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 30) return `${days}일 전`;
  return new Date(timestamp).toLocaleDateString("ko-KR");
}

// 숫자 → K 단위
export function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// KDA 계산
export function calcKda(kills: number, deaths: number, assists: number): string {
  if (deaths === 0) return "Perfect";
  return ((kills + assists) / deaths).toFixed(2);
}

// 티어 한글
export function tierKr(tier: string, rank: string): string {
  const tierMap: Record<string, string> = {
    IRON: "아이언",
    BRONZE: "브론즈",
    SILVER: "실버",
    GOLD: "골드",
    PLATINUM: "플래티넘",
    EMERALD: "에메랄드",
    DIAMOND: "다이아",
    MASTER: "마스터",
    GRANDMASTER: "그랜드마스터",
    CHALLENGER: "챌린저",
  };
  const kr = tierMap[tier] ?? tier;
  const noRank = ["MASTER", "GRANDMASTER", "CHALLENGER"].includes(tier);
  return noRank ? kr : `${kr} ${rank}`;
}

// 큐 타입 한글
export function queueKr(queueType: string): string {
  const map: Record<string, string> = {
    RANKED_SOLO_5x5: "솔로랭크",
    RANKED_FLEX_SR: "자유랭크",
  };
  return map[queueType] ?? queueType;
}

// 퍼센트 포맷
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
