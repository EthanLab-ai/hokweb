"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { laneLabel, LANES, type HeroIndex, type RankEntry, type Rankings } from "@/lib/data";
import { rate } from "@/lib/format";
import TierBadge from "./TierBadge";

type Metric = "winRate" | "pickRate" | "banRate";

const METRICS: { key: Metric; label: string }[] = [
  { key: "winRate", label: "勝率" },
  { key: "pickRate", label: "出場率" },
  { key: "banRate", label: "禁用率" },
];

export default function TrendsTable({
  rankings,
  heroes,
}: {
  rankings: Rankings;
  heroes: HeroIndex[];
}) {
  const [lane, setLane] = useState<number | "all">("all");
  const [metric, setMetric] = useState<Metric>("winRate");

  const byId = useMemo(() => new Map(heroes.map((h) => [h.id, h])), [heroes]);

  const rows = useMemo(() => {
    const src = lane === "all" ? rankings.all : (rankings.lanes[String(lane)] ?? []);
    return [...src]
      .filter((r) => r[metric] != null)
      .sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0))
      .map((entry) => ({ entry, hero: byId.get(entry.heroId) }))
      .filter((x): x is { entry: RankEntry; hero: HeroIndex } => x.hero != null);
  }, [rankings, lane, metric, byId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tab active={lane === "all"} onClick={() => setLane("all")}>
          全部分路
        </Tab>
        {LANES.map((l) => (
          <Tab key={l.id} active={lane === l.id} onClick={() => setLane(l.id)}>
            {l.name}
          </Tab>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">排序依據</span>
        {METRICS.map((m) => (
          <Tab key={m.key} active={metric === m.key} onClick={() => setMetric(m.key)}>
            {m.label}
          </Tab>
        ))}
        <span className="ml-auto text-xs text-slate-500">共 {rows.length} 位英雄</span>
      </div>

      <div className="ui-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-850 text-xs text-slate-500">
            <tr>
              <th className="w-12 px-3 py-2 text-left font-medium">#</th>
              <th className="px-3 py-2 text-left font-medium">英雄</th>
              <th className="hidden px-3 py-2 text-left font-medium sm:table-cell">分路</th>
              <th className="px-3 py-2 text-right font-medium">勝率</th>
              <th className="px-3 py-2 text-right font-medium">出場率</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">禁用率</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ entry, hero }, i) => (
              <tr key={hero.id} className="border-t border-ink-800/70 hover:bg-ink-850/60">
                <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                <td className="px-3 py-2">
                  <Link href={`/heroes/${hero.slug}/`} className="flex items-center gap-2">
                    <img
                      src={hero.icon}
                      alt={hero.name}
                      width={32}
                      height={32}
                      loading="lazy"
                      className="h-8 w-8 rounded bg-ink-800 object-cover"
                    />
                    <span className="font-medium text-slate-200 hover:text-gold-400">
                      {hero.name}
                    </span>
                    <TierBadge tier={hero.tier} />
                  </Link>
                </td>
                <td className="hidden px-3 py-2 text-slate-400 sm:table-cell">{laneLabel(hero)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-jade-400">
                  {rate(entry.winRate)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-300">
                  {rate(entry.pickRate)}
                </td>
                <td className="hidden px-3 py-2 text-right tabular-nums text-slate-400 sm:table-cell">
                  {rate(entry.banRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-md border px-2.5 py-1 text-xs transition-colors " +
        (active
          ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
          : "border-ink-700/70 bg-ink-900 text-slate-400 hover:border-ink-600 hover:text-slate-200")
      }
    >
      {children}
    </button>
  );
}
