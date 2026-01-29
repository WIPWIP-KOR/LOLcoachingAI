"""Riot API 클라이언트 - Match-V5 타임라인 데이터 조회"""

import os
import requests
from typing import Optional


class RiotAPIClient:
    """Riot Games API 클라이언트"""

    # 리전별 라우팅 값
    PLATFORM_ROUTING = {
        "kr": "kr.api.riotgames.com",
        "na1": "na1.api.riotgames.com",
        "euw1": "euw1.api.riotgames.com",
        "eun1": "eun1.api.riotgames.com",
        "jp1": "jp1.api.riotgames.com",
    }

    REGIONAL_ROUTING = {
        "kr": "asia.api.riotgames.com",
        "jp1": "asia.api.riotgames.com",
        "na1": "americas.api.riotgames.com",
        "euw1": "europe.api.riotgames.com",
        "eun1": "europe.api.riotgames.com",
    }

    def __init__(self, api_key: Optional[str] = None, platform: str = "kr"):
        self.api_key = api_key or os.getenv("RIOT_API_KEY")
        if not self.api_key:
            raise ValueError("RIOT_API_KEY가 설정되지 않았습니다.")

        self.platform = platform
        self.platform_url = f"https://{self.PLATFORM_ROUTING[platform]}"
        self.regional_url = f"https://{self.REGIONAL_ROUTING[platform]}"
        self.headers = {"X-Riot-Token": self.api_key}

    def _request(self, url: str) -> dict:
        """API 요청 실행"""
        response = requests.get(url, headers=self.headers, timeout=10)
        response.raise_for_status()
        return response.json()

    def get_account_by_riot_id(self, game_name: str, tag_line: str) -> dict:
        """Riot ID로 계정 정보 조회 (PUUID 획득)"""
        url = f"{self.regional_url}/riot/account/v1/accounts/by-riot-id/{game_name}/{tag_line}"
        return self._request(url)

    def get_summoner_by_puuid(self, puuid: str) -> dict:
        """PUUID로 소환사 정보 조회"""
        url = f"{self.platform_url}/lol/summoner/v4/summoners/by-puuid/{puuid}"
        return self._request(url)

    def get_match_ids(
        self, puuid: str, count: int = 20, queue: Optional[int] = None
    ) -> list[str]:
        """최근 매치 ID 목록 조회

        Args:
            puuid: 플레이어 PUUID
            count: 가져올 매치 수 (최대 100)
            queue: 큐 타입 필터 (420=솔로랭크, 440=자유랭크)
        """
        params = f"count={count}"
        if queue:
            params += f"&queue={queue}"

        url = f"{self.regional_url}/lol/match/v5/matches/by-puuid/{puuid}/ids?{params}"
        return self._request(url)

    def get_match(self, match_id: str) -> dict:
        """매치 상세 정보 조회"""
        url = f"{self.regional_url}/lol/match/v5/matches/{match_id}"
        return self._request(url)

    def get_match_timeline(self, match_id: str) -> dict:
        """매치 타임라인 조회 (정글 분석의 핵심 데이터)

        타임라인에 포함된 데이터:
        - frames: 1분 단위 스냅샷 (챔피언 위치, CS, 골드, 레벨 등)
        - events: 모든 게임 이벤트
            - CHAMPION_KILL: 킬/데스 정보
            - WARD_PLACED/WARD_KILL: 시야 관련
            - ELITE_MONSTER_KILL: 드래곤, 바론, 전령
            - ITEM_PURCHASED: 아이템 구매
        """
        url = f"{self.regional_url}/lol/match/v5/matches/{match_id}/timeline"
        return self._request(url)


def find_jungler_participant_id(match_data: dict, puuid: str) -> Optional[int]:
    """매치 데이터에서 정글러의 participantId 찾기

    Args:
        match_data: get_match()로 받은 매치 데이터
        puuid: 분석 대상 플레이어의 PUUID

    Returns:
        정글러의 participantId (1-10), 정글러가 아니면 None
    """
    participants = match_data["info"]["participants"]

    for p in participants:
        if p["puuid"] == puuid:
            # teamPosition 또는 individualPosition으로 정글 확인
            position = p.get("teamPosition") or p.get("individualPosition")
            if position == "JUNGLE":
                return p["participantId"]
            return None

    return None


def get_all_junglers(match_data: dict) -> list[dict]:
    """매치의 모든 정글러 정보 반환 (양 팀)"""
    participants = match_data["info"]["participants"]
    junglers = []

    for p in participants:
        position = p.get("teamPosition") or p.get("individualPosition")
        if position == "JUNGLE":
            junglers.append(
                {
                    "participantId": p["participantId"],
                    "puuid": p["puuid"],
                    "summonerName": p.get("riotIdGameName", p.get("summonerName")),
                    "championName": p["championName"],
                    "teamId": p["teamId"],
                    "win": p["win"],
                }
            )

    return junglers
