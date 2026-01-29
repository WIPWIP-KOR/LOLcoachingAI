"""LLM 코칭 피드백 생성기 - Claude API를 활용한 자연어 코칭"""

import os
import json
from typing import Optional
from .jungle_analyzer import JungleAnalysisResult, CoachingPoint


def build_coaching_prompt(analysis: JungleAnalysisResult) -> str:
    """코칭 프롬프트 생성"""

    # 코칭 포인트를 카테고리별로 그룹화
    points_by_category = {}
    for point in analysis.coaching_points:
        if point.category not in points_by_category:
            points_by_category[point.category] = []
        points_by_category[point.category].append(point)

    # 코칭 포인트 포맷팅
    points_text = ""
    for category, points in points_by_category.items():
        category_names = {
            "early_route": "초반 루트",
            "ganking": "갱킹",
            "objective": "오브젝트",
            "death": "데스",
            "vision": "시야",
            "farming": "파밍",
        }
        points_text += f"\n### {category_names.get(category, category)}\n"
        for p in points:
            severity_icon = {"info": "ℹ️", "warning": "⚠️", "critical": "🔴"}.get(
                p.severity, ""
            )
            points_text += f"- [{p.time_str}] {severity_icon} {p.title}: {p.analysis}\n"

    prompt = f"""당신은 리그 오브 레전드 정글 포지션 전문 코치입니다.
아래 게임 데이터를 분석하여 플레이어에게 구체적이고 실용적인 코칭 피드백을 제공해주세요.

## 게임 정보
- 챔피언: {analysis.champion_name}
- 게임 결과: {"승리" if analysis.win else "패배"}
- 게임 시간: {analysis.game_duration_minutes:.1f}분

## 스탯
- KDA: {analysis.total_kills}/{analysis.total_deaths}/{analysis.total_assists}
- 드래곤: {analysis.dragons_taken}개, 전령: {analysis.heralds_taken}개, 바론: {analysis.barons_taken}개
- 와드 설치: {analysis.wards_placed}개, 와드 제거: {analysis.wards_killed}개

## 분석된 이벤트
{points_text}

## 요청사항
위 데이터를 바탕으로 다음 형식으로 코칭 피드백을 작성해주세요:

1. **게임 요약** (2-3문장)
2. **잘한 점** (있다면)
3. **개선이 필요한 점** (구체적인 타임스탬프와 함께)
4. **다음 게임을 위한 팁** (1-2개의 실천 가능한 조언)

피드백은 친근하지만 전문적인 톤으로 작성하고, 한국어로 답변해주세요.
구체적인 시간과 상황을 언급하여 플레이어가 VOD를 다시 볼 때 참고할 수 있도록 해주세요.
"""
    return prompt


def generate_coaching_feedback_with_claude(
    analysis: JungleAnalysisResult,
    api_key: Optional[str] = None,
) -> str:
    """Claude API를 사용하여 코칭 피드백 생성"""
    try:
        import anthropic
    except ImportError:
        return generate_fallback_feedback(analysis)

    api_key = api_key or os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return generate_fallback_feedback(analysis)

    client = anthropic.Anthropic(api_key=api_key)
    prompt = build_coaching_prompt(analysis)

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1500,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text


def generate_fallback_feedback(analysis: JungleAnalysisResult) -> str:
    """API 없이 기본 피드백 생성"""

    feedback_parts = []

    # 게임 요약
    result_text = "승리" if analysis.win else "패배"
    feedback_parts.append(f"## 🎮 게임 요약")
    feedback_parts.append(
        f"{analysis.champion_name}으로 {analysis.game_duration_minutes:.0f}분 경기를 "
        f"{result_text}했습니다. KDA는 {analysis.total_kills}/{analysis.total_deaths}/{analysis.total_assists}입니다.\n"
    )

    # 오브젝트 통계
    feedback_parts.append("## 📊 오브젝트 기여")
    feedback_parts.append(
        f"- 드래곤: {analysis.dragons_taken}개\n"
        f"- 전령: {analysis.heralds_taken}개\n"
        f"- 바론: {analysis.barons_taken}개\n"
    )

    # 시야 통계
    feedback_parts.append("## 👁️ 시야 관리")
    feedback_parts.append(
        f"- 와드 설치: {analysis.wards_placed}개\n"
        f"- 와드 제거: {analysis.wards_killed}개\n"
    )

    # 코칭 포인트
    critical_points = [p for p in analysis.coaching_points if p.severity == "critical"]
    warning_points = [p for p in analysis.coaching_points if p.severity == "warning"]

    if critical_points:
        feedback_parts.append("## 🔴 주요 개선 포인트")
        for p in critical_points[:3]:
            feedback_parts.append(f"- **[{p.time_str}] {p.title}**: {p.analysis}")
        feedback_parts.append("")

    if warning_points:
        feedback_parts.append("## ⚠️ 참고 사항")
        for p in warning_points[:5]:
            feedback_parts.append(f"- **[{p.time_str}] {p.title}**: {p.analysis}")
        feedback_parts.append("")

    # 타임라인별 이벤트
    feedback_parts.append("## ⏱️ 타임라인 분석")
    for p in sorted(analysis.coaching_points, key=lambda x: x.timestamp_minutes)[:10]:
        severity_icon = {"info": "ℹ️", "warning": "⚠️", "critical": "🔴"}.get(p.severity, "")
        feedback_parts.append(f"- [{p.time_str}] {severity_icon} {p.title}")

    return "\n".join(feedback_parts)


class JungleCoach:
    """정글 코치 클래스"""

    def __init__(self, use_llm: bool = True, api_key: Optional[str] = None):
        self.use_llm = use_llm
        self.api_key = api_key

    def generate_feedback(self, analysis: JungleAnalysisResult) -> str:
        """분석 결과로 코칭 피드백 생성"""
        if self.use_llm:
            return generate_coaching_feedback_with_claude(analysis, self.api_key)
        return generate_fallback_feedback(analysis)

    def get_quick_summary(self, analysis: JungleAnalysisResult) -> dict:
        """빠른 요약 정보 반환"""
        critical_count = len([p for p in analysis.coaching_points if p.severity == "critical"])
        warning_count = len([p for p in analysis.coaching_points if p.severity == "warning"])

        return {
            "champion": analysis.champion_name,
            "result": "승리" if analysis.win else "패배",
            "kda": f"{analysis.total_kills}/{analysis.total_deaths}/{analysis.total_assists}",
            "duration": f"{analysis.game_duration_minutes:.0f}분",
            "critical_issues": critical_count,
            "warnings": warning_count,
            "total_points": len(analysis.coaching_points),
        }
