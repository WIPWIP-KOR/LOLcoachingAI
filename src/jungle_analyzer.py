"""정글러 분석 로직 - 코칭 포인트 추출"""

from dataclasses import dataclass, field
from typing import Optional
from .timeline_parser import (
    ParsedTimeline,
    ChampionKillEvent,
    MonsterKillEvent,
    WardEvent,
    FrameSnapshot,
    format_time,
)


@dataclass
class CoachingPoint:
    """코칭 포인트"""

    timestamp_minutes: float
    category: str  # early_route, ganking, objective, death, vision
    title: str
    analysis: str
    severity: str = "info"  # info, warning, critical
    data: dict = field(default_factory=dict)

    @property
    def time_str(self) -> str:
        return format_time(self.timestamp_minutes)


@dataclass
class JungleAnalysisResult:
    """정글 분석 결과"""

    participant_id: int
    champion_name: str
    team_id: int
    win: bool
    game_duration_minutes: float
    coaching_points: list[CoachingPoint]

    # 통계
    total_kills: int = 0
    total_deaths: int = 0
    total_assists: int = 0
    dragons_taken: int = 0
    heralds_taken: int = 0
    barons_taken: int = 0
    wards_placed: int = 0
    wards_killed: int = 0


class JungleAnalyzer:
    """정글러 플레이 분석기"""

    def __init__(
        self,
        timeline: ParsedTimeline,
        participant_id: int,
        champion_name: str,
        team_id: int,
        win: bool,
    ):
        self.timeline = timeline
        self.participant_id = participant_id
        self.champion_name = champion_name
        self.team_id = team_id
        self.win = win
        self.coaching_points: list[CoachingPoint] = []

        # 팀 구분 (1-5: 블루팀, 6-10: 레드팀)
        self.is_blue_team = participant_id <= 5
        self.team_participant_ids = (
            list(range(1, 6)) if self.is_blue_team else list(range(6, 11))
        )
        self.enemy_participant_ids = (
            list(range(6, 11)) if self.is_blue_team else list(range(1, 6))
        )

    def analyze(self) -> JungleAnalysisResult:
        """전체 분석 실행"""
        self._analyze_early_route()
        self._analyze_first_gank()
        self._analyze_objectives()
        self._analyze_deaths()
        self._analyze_vision()
        self._analyze_cs_efficiency()

        result = JungleAnalysisResult(
            participant_id=self.participant_id,
            champion_name=self.champion_name,
            team_id=self.team_id,
            win=self.win,
            game_duration_minutes=self.timeline.game_duration_minutes,
            coaching_points=sorted(
                self.coaching_points, key=lambda x: x.timestamp_minutes
            ),
        )

        # 통계 계산
        self._calculate_stats(result)
        return result

    def _analyze_early_route(self):
        """초반 루트 분석 (0~3분)"""
        early_frames = [
            f
            for f in self.timeline.frames
            if f.participant_id == self.participant_id and f.minute <= 3
        ]

        if len(early_frames) < 2:
            return

        # 3분 시점 정글 CS 체크
        frame_3min = next((f for f in early_frames if f.minute == 3), None)
        if frame_3min:
            jungle_cs = frame_3min.jungle_minions_killed
            level = frame_3min.level

            if jungle_cs < 12:
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=3.0,
                        category="early_route",
                        title="초반 파밍 부족",
                        analysis=f"3분 시점 정글 CS가 {jungle_cs}개로 낮습니다. "
                        f"효율적인 동선이라면 12개 이상 확보가 가능합니다.",
                        severity="warning",
                        data={"jungle_cs": jungle_cs, "level": level},
                    )
                )
            elif jungle_cs >= 15:
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=3.0,
                        category="early_route",
                        title="효율적인 초반 파밍",
                        analysis=f"3분 시점 정글 CS {jungle_cs}개, 레벨 {level}로 좋은 시작입니다.",
                        severity="info",
                        data={"jungle_cs": jungle_cs, "level": level},
                    )
                )

    def _analyze_first_gank(self):
        """첫 갱킹 분석 (3~5분)"""
        early_kills = [
            k
            for k in self.timeline.champion_kills
            if 3.0 <= k.minute <= 5.0
            and (
                k.killer_id == self.participant_id
                or self.participant_id in k.assisting_ids
            )
        ]

        early_deaths = [
            k
            for k in self.timeline.champion_kills
            if 3.0 <= k.minute <= 5.0 and k.victim_id == self.participant_id
        ]

        if early_kills:
            first_kill = early_kills[0]
            lane = self._get_lane_from_position(first_kill.position)
            self.coaching_points.append(
                CoachingPoint(
                    timestamp_minutes=first_kill.minute,
                    category="ganking",
                    title="첫 갱킹 성공",
                    analysis=f"{lane}에서 첫 갱킹에 성공했습니다.",
                    severity="info",
                    data={"lane": lane, "position": (first_kill.position.x, first_kill.position.y)},
                )
            )
        elif early_deaths:
            first_death = early_deaths[0]
            area = first_death.position.to_map_area()
            self.coaching_points.append(
                CoachingPoint(
                    timestamp_minutes=first_death.minute,
                    category="ganking",
                    title="초반 갱킹 실패",
                    analysis=f"{area}에서 첫 갱킹 시도 중 사망했습니다. "
                    f"상대 정글러 위치와 라인 상황을 확인 후 갱킹하면 더 안전합니다.",
                    severity="warning",
                    data={"area": area},
                )
            )
        else:
            # 갱킹 시도 없음 - 초반 프레임 위치로 판단
            self.coaching_points.append(
                CoachingPoint(
                    timestamp_minutes=4.0,
                    category="ganking",
                    title="초반 갱킹 기회 검토",
                    analysis="3~5분 사이 갱킹 참여가 없었습니다. "
                    "라인 상황에 따라 초반 갱킹 기회가 있었는지 검토해보세요.",
                    severity="info",
                    data={},
                )
            )

    def _analyze_objectives(self):
        """오브젝트 관련 분석"""
        # 5분 전령 vs 드래곤 분석
        early_objectives = [
            m for m in self.timeline.monster_kills if 4.0 <= m.minute <= 8.0
        ]

        for obj in early_objectives:
            if obj.monster_type in ("DRAGON", "RIFTHERALD"):
                # 우리 팀이 먹었는지 확인
                our_team_kill = obj.killer_id in self.team_participant_ids

                if our_team_kill:
                    self.coaching_points.append(
                        CoachingPoint(
                            timestamp_minutes=obj.minute,
                            category="objective",
                            title=f"{obj.monster_name} 획득",
                            analysis=f"{obj.minute:.1f}분에 {obj.monster_name}을 획득했습니다.",
                            severity="info",
                            data={"monster": obj.monster_type},
                        )
                    )
                else:
                    self.coaching_points.append(
                        CoachingPoint(
                            timestamp_minutes=obj.minute,
                            category="objective",
                            title=f"{obj.monster_name} 상대팀 획득",
                            analysis=f"상대 팀이 {obj.minute:.1f}분에 {obj.monster_name}을 획득했습니다. "
                            f"오브젝트 스폰 전 포지셔닝과 시야 확보를 점검하세요.",
                            severity="warning",
                            data={"monster": obj.monster_type},
                        )
                    )

        # 바론/드래곤 컨테스트 분석 (15분 이후)
        late_objectives = [
            m
            for m in self.timeline.monster_kills
            if m.minute >= 15.0
            and m.monster_type in ("BARON_NASHOR", "DRAGON", "ELDER_DRAGON")
        ]

        for obj in late_objectives:
            nearby_deaths = [
                k
                for k in self.timeline.champion_kills
                if abs(k.minute - obj.minute) < 1.0
                and k.victim_id in self.team_participant_ids
            ]

            if nearby_deaths and obj.killer_id not in self.team_participant_ids:
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=obj.minute,
                        category="objective",
                        title=f"{obj.monster_name} 전투 패배",
                        analysis=f"{obj.monster_name} 전투에서 {len(nearby_deaths)}명이 사망하며 오브젝트를 뺏겼습니다. "
                        f"인원수 확인 후 진입하거나 포기 판단이 필요합니다.",
                        severity="critical",
                        data={"deaths": len(nearby_deaths)},
                    )
                )

    def _analyze_deaths(self):
        """데스 발생 분석"""
        my_deaths = [
            k for k in self.timeline.champion_kills if k.victim_id == self.participant_id
        ]

        for death in my_deaths:
            area = death.position.to_map_area()

            # 근처 와드 확인 (데스 전 30초 내)
            recent_wards = [
                w
                for w in self.timeline.ward_events
                if w.participant_id == self.participant_id
                and w.event_type == "PLACED"
                and death.minute - 0.5 <= w.minute <= death.minute
            ]

            if death.minute < 10:
                # 초반 데스는 더 중요
                severity = "critical" if death.minute < 5 else "warning"
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=death.minute,
                        category="death",
                        title="초반 사망",
                        analysis=f"{area}에서 사망했습니다. "
                        f"초반 데스는 정글 주도권을 잃게 됩니다. "
                        + (
                            "사망 전 시야 확보가 부족했습니다."
                            if not recent_wards
                            else ""
                        ),
                        severity=severity,
                        data={"area": area, "had_vision": len(recent_wards) > 0},
                    )
                )
            else:
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=death.minute,
                        category="death",
                        title="사망 발생",
                        analysis=f"{area}에서 사망했습니다. 해당 시점의 맵 상황과 포지션을 검토하세요.",
                        severity="warning",
                        data={"area": area},
                    )
                )

    def _analyze_vision(self):
        """시야 관리 분석"""
        ward_placed = [
            w
            for w in self.timeline.ward_events
            if w.participant_id == self.participant_id and w.event_type == "PLACED"
        ]
        ward_killed = [
            w
            for w in self.timeline.ward_events
            if w.participant_id == self.participant_id and w.event_type == "KILLED"
        ]

        game_minutes = self.timeline.game_duration_minutes

        # 분당 와드 설치 수
        wards_per_min = len(ward_placed) / max(game_minutes, 1)

        if wards_per_min < 0.3:
            self.coaching_points.append(
                CoachingPoint(
                    timestamp_minutes=game_minutes / 2,
                    category="vision",
                    title="시야 장악 부족",
                    analysis=f"게임 전체에서 와드를 {len(ward_placed)}개 설치했습니다 "
                    f"(분당 {wards_per_min:.2f}개). 정글러는 맵 리딩을 위해 적극적인 와딩이 중요합니다.",
                    severity="warning",
                    data={"total_wards": len(ward_placed), "wards_per_min": wards_per_min},
                )
            )

        # 제어 와드 체크
        control_wards = [w for w in ward_placed if w.ward_type == "CONTROL_WARD"]
        if len(control_wards) < 2 and game_minutes > 15:
            self.coaching_points.append(
                CoachingPoint(
                    timestamp_minutes=15.0,
                    category="vision",
                    title="제어 와드 사용 부족",
                    analysis=f"제어 와드를 {len(control_wards)}개만 사용했습니다. "
                    f"중요 구간(드래곤/바론 주변)에 제어 와드를 적극 활용하세요.",
                    severity="info",
                    data={"control_wards": len(control_wards)},
                )
            )

    def _analyze_cs_efficiency(self):
        """CS 효율성 분석"""
        # 10분, 20분 시점 체크
        for check_minute in [10, 20]:
            if self.timeline.game_duration_minutes < check_minute:
                continue

            frame = next(
                (
                    f
                    for f in self.timeline.frames
                    if f.participant_id == self.participant_id
                    and f.minute == check_minute
                ),
                None,
            )

            if not frame:
                continue

            jungle_cs = frame.jungle_minions_killed
            expected_cs = check_minute * 4  # 분당 4개 기준

            if jungle_cs < expected_cs * 0.7:
                self.coaching_points.append(
                    CoachingPoint(
                        timestamp_minutes=float(check_minute),
                        category="farming",
                        title=f"{check_minute}분 정글 CS 부족",
                        analysis=f"{check_minute}분 시점 정글 CS가 {jungle_cs}개입니다. "
                        f"캠프를 놓치지 않도록 동선을 효율화하세요.",
                        severity="warning",
                        data={"jungle_cs": jungle_cs, "expected": expected_cs},
                    )
                )

    def _get_lane_from_position(self, pos) -> str:
        """좌표로 라인 추정"""
        x, y = pos.x, pos.y

        # 대략적인 라인 판정
        if y > 11000:
            return "탑"
        elif y < 4000:
            return "봇"
        elif 6000 < x < 9000 and 6000 < y < 9000:
            return "미드"
        else:
            return pos.to_map_area()

    def _calculate_stats(self, result: JungleAnalysisResult):
        """통계 계산"""
        result.total_kills = len(
            [k for k in self.timeline.champion_kills if k.killer_id == self.participant_id]
        )
        result.total_deaths = len(
            [k for k in self.timeline.champion_kills if k.victim_id == self.participant_id]
        )
        result.total_assists = len(
            [
                k
                for k in self.timeline.champion_kills
                if self.participant_id in k.assisting_ids
            ]
        )

        result.wards_placed = len(
            [
                w
                for w in self.timeline.ward_events
                if w.participant_id == self.participant_id and w.event_type == "PLACED"
            ]
        )
        result.wards_killed = len(
            [
                w
                for w in self.timeline.ward_events
                if w.participant_id == self.participant_id and w.event_type == "KILLED"
            ]
        )

        for m in self.timeline.monster_kills:
            if m.killer_id == self.participant_id:
                if m.monster_type == "DRAGON":
                    result.dragons_taken += 1
                elif m.monster_type == "RIFTHERALD":
                    result.heralds_taken += 1
                elif m.monster_type == "BARON_NASHOR":
                    result.barons_taken += 1
