import { PLATFORM_TO_REGION, QUEUE_TYPES } from "./constants";
import type {
  RiotAccount,
  RiotSummoner,
  RiotLeagueEntry,
  RiotMatchInfo,
  RiotLiveGame,
  SummonerProfile,
  MatchSummary,
  MatchDetail,
  LeagueEntry,
  ParticipantSummary,
  Region,
} from "./types";

const RIOT_API_KEY = process.env.RIOT_API_KEY!;

async function riotFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "X-Riot-Token": RIOT_API_KEY },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    if (res.status === 404) throw new RiotNotFoundError(url);
    if (res.status === 429) throw new RiotRateLimitError();
    if (res.status === 403) throw new RiotForbiddenError();
    throw new RiotAPIError(`Riot API Error: ${res.status} ${res.statusText}`, res.status);
  }

  return res.json() as Promise<T>;
}

// ==================== Account API ====================

export async function getAccountByRiotId(
  gameName: string,
  tagLine: string,
  region: Region = "asia"
): Promise<RiotAccount> {
  const encoded = `${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  return riotFetch<RiotAccount>(
    `https://${region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encoded}`
  );
}

export async function getAccountByPuuid(
  puuid: string,
  region: Region = "asia"
): Promise<RiotAccount> {
  return riotFetch<RiotAccount>(
    `https://${region}.api.riotgames.com/riot/account/v1/accounts/by-puuid/${puuid}`
  );
}

// ==================== Summoner API ====================

export async function getSummonerByPuuid(
  puuid: string,
  platform: string
): Promise<RiotSummoner> {
  return riotFetch<RiotSummoner>(
    `https://${platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`
  );
}

// ==================== League API ====================

export async function getRankEntries(
  summonerId: string,
  platform: string
): Promise<RiotLeagueEntry[]> {
  return riotFetch<RiotLeagueEntry[]>(
    `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-summoner/${summonerId}`
  );
}

// ==================== Match API ====================

export async function getMatchIds(
  puuid: string,
  region: Region,
  options?: {
    queue?: number;
    type?: string;
    start?: number;
    count?: number;
  }
): Promise<string[]> {
  const params = new URLSearchParams();
  if (options?.queue) params.set("queue", String(options.queue));
  if (options?.type) params.set("type", options.type);
  if (options?.start) params.set("start", String(options.start));
  params.set("count", String(options?.count ?? 20));

  return riotFetch<string[]>(
    `https://${region}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?${params}`
  );
}

export async function getMatch(
  matchId: string,
  region: Region
): Promise<RiotMatchInfo> {
  return riotFetch<RiotMatchInfo>(
    `https://${region}.api.riotgames.com/lol/match/v5/matches/${matchId}`
  );
}

// ==================== Live Game API ====================

export async function getLiveGame(
  puuid: string,
  platform: string
): Promise<RiotLiveGame | null> {
  try {
    return await riotFetch<RiotLiveGame>(
      `https://${platform}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${puuid}`
    );
  } catch (e) {
    if (e instanceof RiotNotFoundError) return null;
    throw e;
  }
}

// ==================== 통합 조회 함수 ====================

export async function getSummonerProfile(
  gameName: string,
  tagLine: string,
  platform: string
): Promise<SummonerProfile> {
  const region = PLATFORM_TO_REGION[platform] as Region;

  // 1. Account 조회 (PUUID)
  const account = await getAccountByRiotId(gameName, tagLine, region);

  // 2. Summoner 조회 (summonerId)
  const summoner = await getSummonerByPuuid(account.puuid, platform);

  // 3. 랭크 조회
  const rankEntries = await getRankEntries(summoner.id, platform);

  const entries: LeagueEntry[] = rankEntries.map((e) => ({
    queueType: e.queueType,
    tier: e.tier,
    rank: e.rank,
    leaguePoints: e.leaguePoints,
    wins: e.wins,
    losses: e.losses,
    veteran: e.veteran,
    inactive: e.inactive,
    freshBlood: e.freshBlood,
    hotStreak: e.hotStreak,
    winRate: Math.round((e.wins / (e.wins + e.losses)) * 100),
  }));

  return {
    puuid: account.puuid,
    gameName: account.gameName,
    tagLine: account.tagLine,
    summonerId: summoner.id,
    profileIconId: summoner.profileIconId,
    summonerLevel: summoner.summonerLevel,
    region: platform,
    rankEntries: entries,
    updatedAt: new Date(),
  };
}

export async function getMatchSummaries(
  puuid: string,
  platform: string,
  count = 20
): Promise<MatchSummary[]> {
  const region = PLATFORM_TO_REGION[platform] as Region;
  const matchIds = await getMatchIds(puuid, region, { count });

  const matches = await Promise.allSettled(
    matchIds.map((id) => getMatch(id, region))
  );

  return matches
    .filter(
      (r): r is PromiseFulfilledResult<RiotMatchInfo> => r.status === "fulfilled"
    )
    .map((r) => parseMatchSummary(r.value, puuid));
}

export async function getMatchDetailById(
  matchId: string,
  platform: string,
  puuid: string
): Promise<MatchDetail> {
  const region = PLATFORM_TO_REGION[platform] as Region;
  const match = await getMatch(matchId, region);
  return parseMatchDetail(match, puuid);
}

// ==================== 파서 ====================

function parseParticipant(p: RiotMatchInfo["info"]["participants"][0]): ParticipantSummary {
  const totalCS = p.totalMinionsKilled + p.neutralMinionsKilled;
  const deaths = p.deaths === 0 ? 1 : p.deaths;
  const kda = parseFloat(((p.kills + p.assists) / deaths).toFixed(2));

  return {
    puuid: p.puuid,
    gameName: p.riotIdGameName || p.summonerName,
    tagLine: p.riotIdTagline || "",
    championId: p.championId,
    championName: p.championName,
    championLevel: p.champLevel,
    kills: p.kills,
    deaths: p.deaths,
    assists: p.assists,
    kda,
    kdaString: `${p.kills}/${p.deaths}/${p.assists}`,
    killParticipation: 0, // 팀 킬 알면 계산
    totalCS,
    csPerMinute: 0, // gameDuration 필요
    visionScore: p.visionScore,
    goldEarned: p.goldEarned,
    totalDamageDealtToChampions: p.totalDamageDealtToChampions,
    items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6],
    spell1Id: p.summoner1Id,
    spell2Id: p.summoner2Id,
    perkKeystone: p.perks?.styles?.[0]?.selections?.[0]?.perk ?? 0,
    perkSubStyle: p.perks?.styles?.[1]?.style ?? 0,
    teamPosition: p.teamPosition || p.individualPosition || "NONE",
    win: p.win,
    teamId: p.teamId,
  };
}

function parseMatchSummary(match: RiotMatchInfo, targetPuuid: string): MatchSummary {
  const { info } = match;
  const targetParticipant = info.participants.find((p) => p.puuid === targetPuuid);
  if (!targetParticipant) throw new Error("Participant not found");

  const gameDurationMin = info.gameDuration / 60;
  const totalCS =
    targetParticipant.totalMinionsKilled + targetParticipant.neutralMinionsKilled;

  const teamParticipants = info.participants.filter(
    (p) => p.teamId === targetParticipant.teamId
  );
  const teamKills = teamParticipants.reduce((sum, p) => sum + p.kills, 0);
  const killParticipation =
    teamKills > 0
      ? Math.round(
          ((targetParticipant.kills + targetParticipant.assists) / teamKills) * 100
        )
      : 0;

  const parsed = parseParticipant(targetParticipant);

  return {
    matchId: match.metadata.matchId,
    queueId: info.queueId,
    queueName: QUEUE_TYPES[info.queueId] ?? info.gameMode,
    gameMode: info.gameMode,
    gameDuration: info.gameDuration,
    gameStartTimestamp: info.gameStartTimestamp,
    win: targetParticipant.win,
    participant: {
      ...parsed,
      csPerMinute: parseFloat((totalCS / gameDurationMin).toFixed(1)),
      killParticipation,
    },
  };
}

function parseMatchDetail(match: RiotMatchInfo, targetPuuid: string): MatchDetail {
  const { info } = match;
  const summary = parseMatchSummary(match, targetPuuid);
  const gameDurationMin = info.gameDuration / 60;

  const participantsByTeam: Record<number, number> = {};
  for (const p of info.participants) {
    participantsByTeam[p.teamId] = (participantsByTeam[p.teamId] ?? 0) + p.kills;
  }

  const participants = info.participants.map((p) => {
    const totalCS = p.totalMinionsKilled + p.neutralMinionsKilled;
    const teamKills = participantsByTeam[p.teamId] ?? 0;
    const killParticipation =
      teamKills > 0
        ? Math.round(((p.kills + p.assists) / teamKills) * 100)
        : 0;

    return {
      ...parseParticipant(p),
      csPerMinute: parseFloat((totalCS / gameDurationMin).toFixed(1)),
      killParticipation,
    };
  });

  return {
    ...summary,
    participants,
    teams: info.teams,
  };
}

// ==================== 에러 클래스 ====================

export class RiotAPIError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "RiotAPIError";
  }
}

export class RiotNotFoundError extends RiotAPIError {
  constructor(url: string) {
    super(`Not found: ${url}`, 404);
    this.name = "RiotNotFoundError";
  }
}

export class RiotRateLimitError extends RiotAPIError {
  constructor() {
    super("Rate limit exceeded", 429);
    this.name = "RiotRateLimitError";
  }
}

export class RiotForbiddenError extends RiotAPIError {
  constructor() {
    super("Invalid API key", 403);
    this.name = "RiotForbiddenError";
  }
}
