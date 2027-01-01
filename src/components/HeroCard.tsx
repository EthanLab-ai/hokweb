import Link from "next/link";
import { laneLabel, ROLE_ZH, type HeroIndex } from "@/lib/data";
import { rate } from "@/lib/format";
import TierBadge from "./TierBadge";

export default function HeroCard({ hero }: { hero: HeroIndex }) {
  return (
    <Link
      href={`/heroes/${hero.slug}/`}
      className="ui-card group flex overflow-hidden transition-colors hover:border-gold-500/50"
    >
      <img
        src={hero.icon}
        alt={hero.name}
        width={64}
        height={64}
        loading="lazy"
        className="h-16 w-16 shrink-0 bg-ink-800 object-cover"
      />
      <div className="flex min-w-0 flex-1 items-center gap-3 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-slate-100 group-hover:text-gold-400">
              {hero.name}
            </span>
            <TierBadge tier={hero.tier} />
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>{ROLE_ZH[hero.role] ?? hero.role}</span>
            <span className="text-ink-600">·</span>
            <span className="truncate">{laneLabel(hero)}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-sm font-semibold text-jade-400">{rate(hero.winRate)}</div>
          <div className="text-[11px] text-slate-500">勝率</div>
        </div>
      </div>
    </Link>
  );
}
