import Image from "next/image";
import { RefreshCw, Shield } from "lucide-react";
import { profileIconUrl } from "@/lib/riot/ddragon";
import type { SummonerProfile } from "@/lib/riot/types";
import { PLATFORM_LABELS } from "@/lib/riot/constants";

interface Props {
  profile: SummonerProfile;
}

export function SummonerHeader({ profile }: Props) {
  const iconUrl = profileIconUrl(profile.profileIconId);
  const regionLabel = PLATFORM_LABELS[profile.region] ?? profile.region.toUpperCase();

  return (
    <div className="card p-6">
      <div className="flex items-start gap-5">
        {/* 프로필 아이콘 */}
        <div className="relative shrink-0">
          <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-brand-500/50">
            <Image
              src={iconUrl}
              alt="profile icon"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[rgb(22_27_34)] border border-[rgb(48_54_61)] text-xs px-2 py-0.5 rounded-full font-medium">
            {profile.summonerLevel}
          </span>
        </div>

        {/* 이름 & 정보 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold truncate">
              {profile.gameName}
            </h1>
            <span className="text-[rgb(139_148_158)] text-lg">#{profile.tagLine}</span>
          </div>

          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-[rgb(139_148_158)] bg-[rgb(33_38_45)] px-2 py-1 rounded">
              <Shield className="w-3 h-3" />
              {regionLabel}
            </span>
          </div>
        </div>

        {/* 갱신 버튼 */}
        <button className="flex items-center gap-1.5 text-sm text-[rgb(139_148_158)] hover:text-brand-400 bg-[rgb(33_38_45)] hover:bg-brand-500/10 border border-[rgb(48_54_61)] hover:border-brand-500/50 px-3 py-2 rounded-lg transition-all">
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:block">갱신</span>
        </button>
      </div>
    </div>
  );
}
