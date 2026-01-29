#!/usr/bin/env python3
"""롤 정글 AI 코칭 서비스 - CLI 인터페이스"""

import argparse
import sys
import os

# .env 파일 로드
try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from .riot_api import RiotAPIClient, find_jungler_participant_id, get_all_junglers
from .timeline_parser import parse_timeline
from .jungle_analyzer import JungleAnalyzer
from .coach import JungleCoach


def print_header():
    """헤더 출력"""
    print("=" * 60)
    print("🎮 롤 정글 AI 코칭 서비스")
    print("=" * 60)
    print()


def analyze_match(
    game_name: str,
    tag_line: str,
    match_index: int = 0,
    platform: str = "kr",
    use_llm: bool = True,
    queue: int | None = None,
):
    """특정 플레이어의 매치 분석"""

    print_header()
    print(f"🔍 플레이어 검색: {game_name}#{tag_line}")
    print()

    try:
        client = RiotAPIClient(platform=platform)

        # 1. 계정 정보 조회
        print("📡 Riot API 연결 중...")
        account = client.get_account_by_riot_id(game_name, tag_line)
        puuid = account["puuid"]
        print(f"✅ 계정 확인: {account['gameName']}#{account['tagLine']}")

        # 2. 매치 목록 조회
        print(f"\n📋 최근 매치 조회 중...")
        match_ids = client.get_match_ids(puuid, count=20, queue=queue)

        if not match_ids:
            print("❌ 매치를 찾을 수 없습니다.")
            return

        print(f"✅ {len(match_ids)}개 매치 발견")

        # 3. 정글 게임 찾기
        print("\n🌲 정글 게임 검색 중...")
        jungle_match_found = False
        jungle_count = 0

        for i, match_id in enumerate(match_ids):
            match_data = client.get_match(match_id)
            participant_id = find_jungler_participant_id(match_data, puuid)

            if participant_id:
                jungle_count += 1
                if jungle_count <= match_index:
                    continue

                jungle_match_found = True
                print(f"✅ 정글 게임 발견: {match_id}")

                # 4. 타임라인 데이터 조회
                print("\n⏱️ 타임라인 데이터 로딩...")
                timeline_data = client.get_match_timeline(match_id)

                # 5. 타임라인 파싱
                print("🔄 데이터 파싱 중...")
                timeline = parse_timeline(timeline_data, participant_id)

                # 6. 정글러 정보 추출
                participants = match_data["info"]["participants"]
                player_info = next(
                    p for p in participants if p["participantId"] == participant_id
                )

                # 7. 분석 실행
                print("📊 게임 분석 중...")
                analyzer = JungleAnalyzer(
                    timeline=timeline,
                    participant_id=participant_id,
                    champion_name=player_info["championName"],
                    team_id=player_info["teamId"],
                    win=player_info["win"],
                )
                analysis_result = analyzer.analyze()

                # 8. 코칭 피드백 생성
                print("🤖 AI 코칭 피드백 생성 중...")
                coach = JungleCoach(use_llm=use_llm)
                feedback = coach.generate_feedback(analysis_result)

                # 9. 결과 출력
                print("\n" + "=" * 60)
                print("📝 코칭 리포트")
                print("=" * 60)
                print()
                print(feedback)
                print()
                print("=" * 60)

                # 빠른 요약
                summary = coach.get_quick_summary(analysis_result)
                print("\n📌 빠른 요약")
                print(f"  챔피언: {summary['champion']}")
                print(f"  결과: {summary['result']}")
                print(f"  KDA: {summary['kda']}")
                print(f"  게임 시간: {summary['duration']}")
                print(f"  주요 이슈: {summary['critical_issues']}개")
                print(f"  주의 사항: {summary['warnings']}개")

                break

            if i >= 10:  # 최근 10경기까지만 검색
                break

        if not jungle_match_found:
            print("❌ 최근 경기 중 정글 게임을 찾을 수 없습니다.")
            print("   (최근 10경기 내 정글 포지션 게임이 필요합니다)")

    except Exception as e:
        print(f"\n❌ 오류 발생: {e}")
        if "403" in str(e):
            print("   → API 키가 유효하지 않거나 만료되었습니다.")
        elif "404" in str(e):
            print("   → 플레이어를 찾을 수 없습니다. Riot ID를 확인해주세요.")
        elif "429" in str(e):
            print("   → API 요청 제한에 도달했습니다. 잠시 후 다시 시도해주세요.")
        raise


def list_recent_matches(
    game_name: str,
    tag_line: str,
    platform: str = "kr",
    count: int = 10,
):
    """최근 매치 목록 출력"""

    print_header()
    print(f"🔍 {game_name}#{tag_line}의 최근 매치")
    print()

    try:
        client = RiotAPIClient(platform=platform)
        account = client.get_account_by_riot_id(game_name, tag_line)
        puuid = account["puuid"]

        match_ids = client.get_match_ids(puuid, count=count)

        print(f"{'#':<3} {'매치 ID':<20} {'챔피언':<12} {'포지션':<8} {'결과':<6} {'KDA':<12}")
        print("-" * 65)

        for i, match_id in enumerate(match_ids, 1):
            match_data = client.get_match(match_id)
            player = next(
                p for p in match_data["info"]["participants"] if p["puuid"] == puuid
            )

            position = player.get("teamPosition", "N/A")
            result = "승리" if player["win"] else "패배"
            kda = f"{player['kills']}/{player['deaths']}/{player['assists']}"

            # 정글 표시
            is_jungle = "🌲" if position == "JUNGLE" else "  "

            print(
                f"{i:<3} {match_id[-15:]:<20} {player['championName']:<12} "
                f"{position:<8} {result:<6} {kda:<12} {is_jungle}"
            )

    except Exception as e:
        print(f"❌ 오류: {e}")
        raise


def main():
    """메인 진입점"""
    parser = argparse.ArgumentParser(
        description="롤 정글 AI 코칭 서비스",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
예시:
  # 특정 플레이어의 최근 정글 게임 분석
  python -m src.main analyze "Hide on bush" "KR1"

  # LLM 없이 기본 분석만
  python -m src.main analyze "Hide on bush" "KR1" --no-llm

  # 최근 매치 목록 보기
  python -m src.main list "Hide on bush" "KR1"

  # 특정 서버 지정
  python -m src.main analyze "Faker" "T1" --platform kr
        """,
    )

    subparsers = parser.add_subparsers(dest="command", help="명령어")

    # analyze 명령어
    analyze_parser = subparsers.add_parser("analyze", help="정글 게임 분석")
    analyze_parser.add_argument("game_name", help="Riot ID 게임 이름")
    analyze_parser.add_argument("tag_line", help="Riot ID 태그라인 (예: KR1)")
    analyze_parser.add_argument(
        "--platform",
        "-p",
        default="kr",
        choices=["kr", "na1", "euw1", "eun1", "jp1"],
        help="게임 서버 (기본: kr)",
    )
    analyze_parser.add_argument(
        "--no-llm",
        action="store_true",
        help="LLM 없이 기본 분석만 수행",
    )
    analyze_parser.add_argument(
        "--match-index",
        "-m",
        type=int,
        default=0,
        help="분석할 정글 게임 인덱스 (0=가장 최근)",
    )
    analyze_parser.add_argument(
        "--ranked",
        "-r",
        action="store_true",
        help="랭크 게임만 검색",
    )

    # list 명령어
    list_parser = subparsers.add_parser("list", help="최근 매치 목록")
    list_parser.add_argument("game_name", help="Riot ID 게임 이름")
    list_parser.add_argument("tag_line", help="Riot ID 태그라인")
    list_parser.add_argument(
        "--platform",
        "-p",
        default="kr",
        choices=["kr", "na1", "euw1", "eun1", "jp1"],
        help="게임 서버",
    )
    list_parser.add_argument(
        "--count",
        "-c",
        type=int,
        default=10,
        help="표시할 매치 수",
    )

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        return

    if args.command == "analyze":
        queue = 420 if args.ranked else None  # 420 = 솔로랭크
        analyze_match(
            game_name=args.game_name,
            tag_line=args.tag_line,
            match_index=args.match_index,
            platform=args.platform,
            use_llm=not args.no_llm,
            queue=queue,
        )

    elif args.command == "list":
        list_recent_matches(
            game_name=args.game_name,
            tag_line=args.tag_line,
            platform=args.platform,
            count=args.count,
        )


if __name__ == "__main__":
    main()
