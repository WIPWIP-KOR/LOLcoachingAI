"""타임라인 데이터 파서 - 정글러 관련 이벤트 추출"""

from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Position:
    """맵 좌표"""

    x: int
    y: int

    def to_map_area(self) -> str:
        """좌표를 맵 영역으로 변환"""
        # 소환사의 협곡 맵 크기: 약 14870 x 14980
        mid_x, mid_y = 7500, 7500

        if self.y > 10000:
            vertical = "상단"
        elif self.y < 5000:
            vertical = "하단"
        else:
            vertical = "중앙"

        if self.x > 10000:
            horizontal = "우측"
        elif self.x < 5000:
            horizontal = "좌측"
        else:
            horizontal = "중앙"

        # 강 영역 판정 (대각선)
        if 4000 < self.x < 11000 and 4000 < self.y < 11000:
            diff = abs(self.x - self.y)
            if diff < 3000:
                return "강"

        return f"{vertical} {horizontal}"


@dataclass
class ChampionKillEvent:
    """챔피언 킬 이벤트"""

    timestamp: int  # 밀리초
    killer_id: int
    victim_id: int
    position: Position
    assisting_ids: list[int] = field(default_factory=list)

    @property
    def minute(self) -> float:
        return self.timestamp / 60000


@dataclass
class WardEvent:
    """와드 설치/제거 이벤트"""

    timestamp: int
    event_type: str  # "PLACED" or "KILLED"
    participant_id: int
    ward_type: str
    position: Position

    @property
    def minute(self) -> float:
        return self.timestamp / 60000


@dataclass
class MonsterKillEvent:
    """엘리트 몬스터 처치 이벤트"""

    timestamp: int
    killer_id: int
    monster_type: str  # DRAGON, BARON_NASHOR, RIFTHERALD
    monster_sub_type: Optional[str]  # 드래곤 종류
    position: Position

    @property
    def minute(self) -> float:
        return self.timestamp / 60000

    @property
    def monster_name(self) -> str:
        names = {
            "DRAGON": "드래곤",
            "BARON_NASHOR": "바론",
            "RIFTHERALD": "전령",
            "ELDER_DRAGON": "장로 드래곤",
        }
        base = names.get(self.monster_type, self.monster_type)

        if self.monster_sub_type:
            sub_names = {
                "FIRE_DRAGON": "불",
                "WATER_DRAGON": "바다",
                "AIR_DRAGON": "바람",
                "EARTH_DRAGON": "대지",
                "HEXTECH_DRAGON": "마법공학",
                "CHEMTECH_DRAGON": "화학공학",
                "ELDER_DRAGON": "장로",
            }
            sub = sub_names.get(self.monster_sub_type, "")
            if sub:
                return f"{sub} {base}"

        return base


@dataclass
class FrameSnapshot:
    """1분 단위 프레임 스냅샷"""

    timestamp: int
    participant_id: int
    position: Position
    current_gold: int
    total_gold: int
    level: int
    minions_killed: int
    jungle_minions_killed: int
    xp: int

    @property
    def minute(self) -> int:
        return self.timestamp // 60000


@dataclass
class ItemEvent:
    """아이템 구매 이벤트"""

    timestamp: int
    participant_id: int
    item_id: int

    @property
    def minute(self) -> float:
        return self.timestamp / 60000


@dataclass
class ParsedTimeline:
    """파싱된 타임라인 데이터"""

    champion_kills: list[ChampionKillEvent]
    ward_events: list[WardEvent]
    monster_kills: list[MonsterKillEvent]
    frames: list[FrameSnapshot]
    item_events: list[ItemEvent]
    game_duration_minutes: float


def parse_timeline(
    timeline_data: dict, participant_id: Optional[int] = None
) -> ParsedTimeline:
    """타임라인 데이터 파싱

    Args:
        timeline_data: Riot API에서 받은 타임라인 데이터
        participant_id: 특정 참가자만 필터링 (None이면 전체)

    Returns:
        ParsedTimeline 객체
    """
    info = timeline_data["info"]
    frames_data = info["frames"]

    champion_kills = []
    ward_events = []
    monster_kills = []
    frames = []
    item_events = []

    game_duration = 0

    for frame in frames_data:
        timestamp = frame["timestamp"]
        game_duration = max(game_duration, timestamp)

        # 프레임별 참가자 상태
        for pid_str, pf in frame.get("participantFrames", {}).items():
            pid = int(pid_str)
            if participant_id and pid != participant_id:
                continue

            pos = pf.get("position", {})
            frames.append(
                FrameSnapshot(
                    timestamp=timestamp,
                    participant_id=pid,
                    position=Position(pos.get("x", 0), pos.get("y", 0)),
                    current_gold=pf.get("currentGold", 0),
                    total_gold=pf.get("totalGold", 0),
                    level=pf.get("level", 1),
                    minions_killed=pf.get("minionsKilled", 0),
                    jungle_minions_killed=pf.get("jungleMinionsKilled", 0),
                    xp=pf.get("xp", 0),
                )
            )

        # 이벤트 파싱
        for event in frame.get("events", []):
            event_type = event.get("type")

            if event_type == "CHAMPION_KILL":
                pos = event.get("position", {})
                kill_event = ChampionKillEvent(
                    timestamp=event["timestamp"],
                    killer_id=event.get("killerId", 0),
                    victim_id=event["victimId"],
                    position=Position(pos.get("x", 0), pos.get("y", 0)),
                    assisting_ids=event.get("assistingParticipantIds", []),
                )

                # 필터링: 관련된 이벤트만
                if participant_id is None or (
                    kill_event.killer_id == participant_id
                    or kill_event.victim_id == participant_id
                    or participant_id in kill_event.assisting_ids
                ):
                    champion_kills.append(kill_event)

            elif event_type in ("WARD_PLACED", "WARD_KILL"):
                pid = event.get("creatorId") or event.get("killerId", 0)
                if participant_id and pid != participant_id:
                    continue

                pos = event.get("position", {})
                ward_events.append(
                    WardEvent(
                        timestamp=event["timestamp"],
                        event_type="PLACED" if event_type == "WARD_PLACED" else "KILLED",
                        participant_id=pid,
                        ward_type=event.get("wardType", "UNKNOWN"),
                        position=Position(pos.get("x", 0), pos.get("y", 0)),
                    )
                )

            elif event_type == "ELITE_MONSTER_KILL":
                killer_id = event.get("killerTeamId")
                # 실제 처치자 ID가 있으면 사용
                if "killerId" in event:
                    killer_id = event["killerId"]
                    if participant_id and killer_id != participant_id:
                        # 정글러와 같은 팀이면 포함
                        if participant_id is None:
                            pass
                        elif participant_id <= 5 and killer_id > 5:
                            continue
                        elif participant_id > 5 and killer_id <= 5:
                            continue

                pos = event.get("position", {})
                monster_kills.append(
                    MonsterKillEvent(
                        timestamp=event["timestamp"],
                        killer_id=killer_id if isinstance(killer_id, int) else 0,
                        monster_type=event.get("monsterType", "UNKNOWN"),
                        monster_sub_type=event.get("monsterSubType"),
                        position=Position(pos.get("x", 0), pos.get("y", 0)),
                    )
                )

            elif event_type == "ITEM_PURCHASED":
                pid = event.get("participantId", 0)
                if participant_id and pid != participant_id:
                    continue

                item_events.append(
                    ItemEvent(
                        timestamp=event["timestamp"],
                        participant_id=pid,
                        item_id=event.get("itemId", 0),
                    )
                )

    return ParsedTimeline(
        champion_kills=champion_kills,
        ward_events=ward_events,
        monster_kills=monster_kills,
        frames=frames,
        item_events=item_events,
        game_duration_minutes=game_duration / 60000,
    )


def format_time(minutes: float) -> str:
    """분을 MM:SS 형식으로 변환"""
    total_seconds = int(minutes * 60)
    m = total_seconds // 60
    s = total_seconds % 60
    return f"{m}:{s:02d}"
