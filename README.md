# 롤 정글 AI 코칭 서비스 (MVP)

리그 오브 레전드 매치 데이터를 분석해서 정글러에게 타임라인별 코칭 피드백을 제공하는 서비스입니다.

## 기능

- Riot API를 통한 매치 타임라인 데이터 조회
- 정글러의 주요 판단 포인트 자동 분석
  - 초반 루트 효율성 (0~3분)
  - 갱킹 타이밍 및 성공률 (3~5분)
  - 오브젝트 컨트롤 (드래곤, 전령, 바론)
  - 데스 분석 및 원인 파악
  - 시야 관리 효율성
- Claude AI를 활용한 자연어 코칭 피드백 생성

## 설치

```bash
# 의존성 설치
pip install -r requirements.txt

# 환경 변수 설정
cp .env.example .env
# .env 파일을 열어 API 키 입력
```

## API 키 발급

1. **Riot API 키**: https://developer.riotgames.com
   - 개발자 포탈에서 무료 개발 키 발급 가능

2. **Claude API 키**: https://console.anthropic.com
   - LLM 코칭 피드백 기능 사용 시 필요

## 사용법

```bash
# 특정 플레이어의 최근 정글 게임 분석
python -m src.main analyze "게임이름" "태그"

# 예시: 한국 서버 플레이어
python -m src.main analyze "Hide on bush" "KR1"

# LLM 없이 기본 분석만 (API 키 없이 사용 가능)
python -m src.main analyze "Hide on bush" "KR1" --no-llm

# 최근 매치 목록 보기
python -m src.main list "Hide on bush" "KR1"

# 랭크 게임만 검색
python -m src.main analyze "Hide on bush" "KR1" --ranked

# 다른 서버 사용
python -m src.main analyze "Summoner" "NA1" --platform na1
```

## 분석 항목

| 타이밍 | 분석 내용 |
|--------|-----------|
| 초반 루트 (0~3분) | 정글 CS 효율, 동선 최적화 |
| 첫 갱킹 (3~5분) | 갱킹 성공/실패, 라인 선택 |
| 5분 | 전령 vs 드래곤 선택 |
| 오브젝트 스폰 | 포지셔닝, 시야 장악 여부 |
| 데스 발생 시 | 사망 위치, 시야 상태 분석 |

## 프로젝트 구조

```
LOLcoachingAI/
├── src/
│   ├── __init__.py
│   ├── main.py              # CLI 인터페이스
│   ├── riot_api.py          # Riot API 클라이언트
│   ├── timeline_parser.py   # 타임라인 데이터 파서
│   ├── jungle_analyzer.py   # 정글러 분석 로직
│   └── coach.py             # LLM 코칭 피드백 생성
├── requirements.txt
├── .env.example
└── README.md
```

## 지원 서버

- `kr` - 한국 (기본)
- `na1` - 북미
- `euw1` - 유럽 서부
- `eun1` - 유럽 북동
- `jp1` - 일본

## 출력 예시

```
🎮 롤 정글 AI 코칭 서비스
============================================================

📝 코칭 리포트
============================================================

## 🎮 게임 요약
리신으로 28분 경기를 승리했습니다. KDA는 8/3/12입니다.

## ✅ 잘한 점
- 3:30에 미드 갱킹 성공으로 초반 주도권 확보
- 드래곤 2개 확보로 오브젝트 컨트롤 우수

## ⚠️ 개선이 필요한 점
- [7:23] 상단 강에서 사망 - 시야 없이 진입하여 위험
- [15:00] 시야 장악 부족 - 제어 와드 1개만 사용

## 💡 다음 게임 팁
1. 적 정글러 위치 확인 후 갱킹 진입하기
2. 리콜 시 제어 와드 꾸준히 구매하기
```
