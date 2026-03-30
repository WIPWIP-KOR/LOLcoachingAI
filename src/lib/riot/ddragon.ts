import { DDRAGON_BASE, DDRAGON_IMG } from "./constants";

// Data Dragon 이미지 URL 헬퍼
export function championIconUrl(championName: string): string {
  return `${DDRAGON_IMG}/champion/${championName}.png`;
}

export function championSplashUrl(championName: string, skin = 0): string {
  return `${DDRAGON_BASE}/img/champion/splash/${championName}_${skin}.jpg`;
}

export function championLoadingUrl(championName: string, skin = 0): string {
  return `${DDRAGON_BASE}/img/champion/loading/${championName}_${skin}.jpg`;
}

export function profileIconUrl(iconId: number): string {
  return `${DDRAGON_IMG}/profileicon/${iconId}.png`;
}

export function itemIconUrl(itemId: number): string {
  if (!itemId || itemId === 0) return "";
  return `${DDRAGON_IMG}/item/${itemId}.png`;
}

export function spellIconUrl(spellId: number): string {
  // summoner spell ID to key mapping (주요 스펠만)
  const spellMap: Record<number, string> = {
    1: "SummonerBoost",     // 정화
    3: "SummonerExhaust",   // 탈진
    4: "SummonerFlash",     // 점멸
    6: "SummonerHaste",     // 유령
    7: "SummonerHeal",      // 회복
    11: "SummonerSmite",    // 강타
    12: "SummonerTeleport", // 순간이동
    13: "SummonerMana",     // 명료
    14: "SummonerDot",      // 점화
    21: "SummonerBarrier",  // 방어막
    32: "SummonerSnowball", // 눈덩이
  };
  const spellKey = spellMap[spellId] ?? "SummonerFlash";
  return `${DDRAGON_IMG}/spell/${spellKey}.png`;
}

export function runeIconUrl(runeId: number): string {
  // Community Dragon에서 룬 아이콘 제공
  return `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/styles/${runeId}.png`;
}

export function tierIconUrl(tier: string): string {
  const t = tier.toLowerCase();
  return `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/ranked-emblem/emblem-${t}.png`;
}

// 챔피언 이름 정규화 (API 응답 기준)
export function normalizeChampionName(name: string): string {
  const overrides: Record<string, string> = {
    "Fiddlesticks": "FiddleSticks",
    "Nunu & Willump": "Nunu",
    "Renata Glasc": "Renata",
    "Wukong": "MonkeyKing",
    "LeBlanc": "Leblanc",
    "Kog'Maw": "KogMaw",
    "Cho'Gath": "Chogath",
    "Vel'Koz": "Velkoz",
    "Kai'Sa": "Kaisa",
    "Kha'Zix": "Khazix",
    "Rek'Sai": "RekSai",
    "Bel'Veth": "Belveth",
  };
  return overrides[name] ?? name.replace(/['\s]/g, "").replace(/&.*/, "");
}
