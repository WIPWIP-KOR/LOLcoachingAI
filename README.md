# LOL코치AI - 롤 전적검색 & AI 코칭 플랫폼

롤 전적검색부터 AI 리플레이 분석까지 제공하는 LoL 분석 플랫폼

## 개발 로드맵

- **Phase 1 (현재)**: 전적검색 MVP — 소환사 검색, 전적, 랭크, 챔피언 통계, 멀티서치, 리플레이 업로드
- **Phase 2**: AI 코칭 — 리플레이 분석, 갈등 판별, 결제
- **Phase 3**: 커뮤니티 — 게시판, 공유, 투표

## 기술 스택

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, TanStack Query, Zustand
- **Backend**: Next.js API Routes, Prisma ORM, PostgreSQL (Neon/Supabase)
- **Cache**: Redis (Upstash)
- **Storage**: Cloudflare R2 (Phase 2)
- **AI**: Gemini 2.0 Flash / Claude API (Phase 2)
- **API**: Riot Games API v5, Data Dragon

## 시작하기

### 1. 환경 설정

```bash
cp .env.example .env
# .env 파일에 API 키 입력
```

### 2. 의존성 설치

```bash
npm install
```

### 3. DB 설정

```bash
npm run db:push      # DB 스키마 동기화
npm run db:generate  # Prisma Client 생성
```

### 4. 개발 서버 실행

```bash
npm run dev
```

## 환경 변수

| 변수 | 설명 | 필수 |
|------|------|------|
| `RIOT_API_KEY` | Riot Games API Key | ✅ |
| `DATABASE_URL` | PostgreSQL 연결 URL | ✅ |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis URL | 권장 |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis Token | 권장 |
| `NEXTAUTH_SECRET` | NextAuth 비밀키 | Phase 2 |

## 면책 조항

LOL코치AI는 Riot Games와 공식적으로 제휴된 서비스가 아닙니다.
