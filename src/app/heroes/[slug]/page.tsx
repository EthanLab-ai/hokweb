import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getHero, laneLabel, ROLE_ZH } from "@/lib/data";
import { getCounters } from "@/lib/counters-store";
import { dateLabel, rate } from "@/lib/format";
import TierBadge from "@/components/TierBadge";
import { CounterChipGrid, CounterFocus } from "@/components/CounterView";

// 克制關係可從後台即時編輯，因此此頁改為每次請求即時渲染。
export const dynamic = "force-dynamic";

const LORE_LABELS: Record<string, string> = {
  region: "地區",
  identity: "身分",
  height: "身高",
  energy: "能量",
};

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const hero = getHero(params.slug);
  if (!hero) return { title: "英雄" };
  return {
    title: `${hero.name} 技能與勝率`,
    description: `${hero.name}（${ROLE_ZH[hero.role] ?? hero.role}）的技能、搭檔與勝率統計。`,
  };
}

export default function HeroDetailPage({ params }: { params: { slug: string } }) {
  const hero = getHero(params.slug);
  if (!hero) notFound();
  const lore = Object.entries(hero.lore).filter(([, v]) => v);
  const counters = getCounters(hero.slug);

  return (
    <div className="space-y-8">
      <nav className="text-xs text-slate-500">
        <Link href="/heroes/" className="hover:text-gold-400">
          英雄圖鑑
        </Link>
        <span className="mx-1">/</span>
        <span className="text-slate-400">{hero.name}</span>
      </nav>

      <section className="ui-card overflow-hidden">
        <div className="relative h-44 sm:h-56">
          <img
            src={hero.cover}
            alt={hero.name}
            className="h-full w-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-ink-950/60" />
          <div className="absolute inset-0 flex items-end p-5">
            <div className="flex items-center gap-4">
              <img
                src={hero.icon}
                alt={hero.name}
                width={64}
                height={64}
                className="h-16 w-16 rounded-lg border border-ink-700 bg-ink-900 object-cover"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl text-slate-100">{hero.name}</h1>
                  <TierBadge tier={hero.tier} />
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  {ROLE_ZH[hero.role] ?? hero.role}
                  {hero.roleMinor ? ` / ${ROLE_ZH[hero.roleMinor] ?? hero.roleMinor}` : ""} ·{" "}
                  {laneLabel(hero)}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-ink-800/70 border-t border-ink-800/70 sm:grid-cols-4 sm:divide-x">
          <Stat label="勝率" value={rate(hero.winRate)} accent />
          <Stat label="出場率" value={rate(hero.pickRate)} />
          <Stat label="禁用率" value={rate(hero.banRate)} />
          <Stat label="上線日期" value={dateLabel(hero.listedAt)} />
        </div>
      </section>

      {hero.skills.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-slate-100">技能</h2>
          <div className="space-y-3">
            {hero.skills.map((s) => (
              <div key={s.id} className="ui-card flex gap-3 p-3">
                <img
                  src={s.icon}
                  alt={s.name}
                  width={48}
                  height={48}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded-md border border-ink-700/60 bg-ink-850 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-100">{s.name}</span>
                    {s.passive && <span className="ui-chip">被動</span>}
                    {s.ult && <span className="ui-chip">大招</span>}
                    {s.cd != null && s.cd > 0 && (
                      <span className="text-xs text-slate-500">冷卻 {s.cd}s</span>
                    )}
                    {s.cost != null && s.cost > 0 && (
                      <span className="text-xs text-slate-500">消耗 {s.cost}</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.desc}</p>
                  {s.tags.length ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.tags.map((t) => (
                        <span key={t} className="ui-chip">
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {hero.synergy.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-slate-100">搭檔組合</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hero.synergy.slice(0, 6).map((c, i) => (
              <div key={i} className="ui-card p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {c.heroes.map((h) => (
                    <span key={h.id} className="flex items-center gap-1.5">
                      <img
                        src={h.icon}
                        alt={h.name}
                        width={28}
                        height={28}
                        loading="lazy"
                        className="h-7 w-7 rounded bg-ink-800 object-cover"
                      />
                      <span className="text-xs text-slate-300">{h.name}</span>
                    </span>
                  ))}
                </div>
                {c.value && (
                  <div className="mt-2 text-xs text-jade-400">勝率 {c.value}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {counters && (counters.counters.length || counters.counteredBy.length) ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-slate-100">克制鏈</h2>
          <div className="ui-card space-y-4 p-4">
            <CounterFocus
              self={counters.self}
              left={counters.counteredBy[0] ?? null}
              right={counters.counters[0] ?? null}
            />
            <div className="grid gap-4 border-t border-ink-800/70 pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-slate-200">
                  克制的英雄{" "}
                  <span className="text-xs text-slate-500">（{counters.counters.length}）</span>
                </h3>
                <CounterChipGrid heroes={counters.counters} />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-slate-200">
                  被克制的英雄{" "}
                  <span className="text-xs text-slate-500">（{counters.counteredBy.length}）</span>
                </h3>
                <CounterChipGrid heroes={counters.counteredBy} />
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {hero.adjustments.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-slate-100">版本調整</h2>
          <div className="space-y-2">
            {hero.adjustments.slice(0, 8).map((a, i) => (
              <div key={i} className="ui-card flex gap-3 p-3">
                <div className="w-24 shrink-0 text-xs text-slate-500">
                  <div>{dateLabel(a.date)}</div>
                  {a.version && <div className="mt-0.5 truncate">{a.version}</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-200">{a.title || "調整"}</span>
                    {a.current && <span className="ui-chip">最新</span>}
                  </div>
                  {a.desc && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{a.desc}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {lore.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-slate-100">英雄檔案</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {lore.map(([k, v]) => (
              <div key={k} className="ui-card p-3">
                <dt className="text-xs text-slate-500">{LORE_LABELS[k] ?? k}</dt>
                <dd className="mt-1 truncate text-sm text-slate-200">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="px-4 py-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={"mt-1 text-lg font-semibold " + (accent ? "text-jade-400" : "text-slate-200")}>
        {value}
      </div>
    </div>
  );
}
