import { BarChart3, Brain, Users, Trophy } from "lucide-react";

const features = [
  {
    icon: BarChart3,
    title: "상세 전적 분석",
    desc: "최근 20~50게임 KDA, CS, 아이템 빌드, 챔피언별 승률 통계를 한눈에 확인",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
  },
  {
    icon: Trophy,
    title: "랭크 & 인게임",
    desc: "솔로/자유랭크 티어와 LP, 현재 진행 중인 게임 정보를 실시간으로 확인",
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
  },
  {
    icon: Users,
    title: "멀티서치",
    desc: "5명의 닉네임을 한번에 검색해 팀원 전적을 빠르게 비교 분석",
    color: "text-green-400",
    bg: "bg-green-400/10",
  },
  {
    icon: Brain,
    title: "AI 코칭 (출시 예정)",
    desc: "리플레이 영상을 업로드하면 AI가 포지셔닝, 스킬 타이밍, 오브젝트 판단을 분석",
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    badge: "Coming Soon",
  },
];

export function FeaturedSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <h2 className="text-2xl font-bold text-center mb-10">주요 기능</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f) => (
          <div key={f.title} className="card p-6 flex flex-col gap-3 hover:border-brand-500/50 transition-colors">
            <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center`}>
              <f.icon className={`w-5 h-5 ${f.color}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm">{f.title}</h3>
                {f.badge && (
                  <span className="text-[10px] bg-purple-500/20 text-purple-400 border border-purple-500/30 px-1.5 py-0.5 rounded">
                    {f.badge}
                  </span>
                )}
              </div>
              <p className="text-[rgb(139_148_158)] text-xs mt-1.5 leading-relaxed">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
