"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CounterRef, CounterRelation } from "@/lib/counters";
import { CounterChipGrid, CounterFocus } from "@/components/CounterView";
import TierBadge from "@/components/TierBadge";

export default function CounterExplorer({
  heroes,
  map,
}: {
  heroes: CounterRef[];
  map: Record<string, CounterRelation>;
}) {
  const defaultSlug =
    heroes.find(
      (h) => (map[h.slug]?.counters.length ?? 0) > 0 || (map[h.slug]?.counteredBy.length ?? 0) > 0,
    )?.slug ?? heroes[0]?.slug ?? "";
  const [slug, setSlug] = useState(defaultSlug);
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? heroes.filter((h) => h.name.toLowerCase().includes(needle)) : heroes;
  }, [heroes, q]);

  const rel = map[slug];

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜尋英雄名稱"
          className="h-9 w-full rounded-md border border-ink-700/70 bg-ink-900 px-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-gold-500/50"
        />
        <div className="ui-card max-h-[560px] overflow-y-auto p-1">
          {list.map((h) => (
            <button
              key={h.slug}
              type="button"
              onClick={() => setSlug(h.slug)}
              className={
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors " +
                (slug === h.slug ? "bg-ink-800" : "hover:bg-ink-850")
              }
            >
              <img
                src={h.icon}
                alt={h.name}
                width={28}
                height={28}
                loading="lazy"
                className="h-7 w-7 shrink-0 rounded bg-ink-800 object-cover"
              />
              <span
                className={
                  "flex-1 truncate text-sm " + (slug === h.slug ? "text-gold-400" : "text-slate-300")
                }
              >
                {h.name}
              </span>
              <TierBadge tier={h.tier} />
            </button>
          ))}
          {!list.length && <p className="px-2 py-6 text-center text-xs text-slate-500">找不到英雄。</p>}
        </div>
      </aside>

      <section className="space-y-4">
        {rel ? (
          <>
            <div className="ui-card flex items-center gap-3 p-4">
              <img
                src={rel.self.icon}
                alt={rel.self.name}
                width={48}
                height={48}
                className="h-12 w-12 rounded-lg border border-ink-700 bg-ink-800 object-cover"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl text-slate-100">{rel.self.name}</span>
                  <TierBadge tier={rel.self.tier} />
                </div>
                <Link
                  href={`/heroes/${rel.self.slug}/`}
                  className="text-xs text-gold-400 hover:underline"
                >
                  查看英雄詳情 →
                </Link>
              </div>
            </div>

            <div className="ui-card space-y-2 p-4">
              <h3 className="text-sm font-medium text-slate-200">克制鏈路</h3>
              <p className="text-xs text-slate-500">中間為當前英雄，點擊左右任一位可沿克制關係追蹤。</p>
              <CounterFocus
                self={rel.self}
                left={rel.counteredBy[0] ?? null}
                right={rel.counters[0] ?? null}
                onSelect={setSlug}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="ui-card space-y-3 p-4">
                <h3 className="text-sm font-medium text-slate-200">
                  克制的英雄 <span className="text-xs text-slate-500">（{rel.counters.length}）</span>
                </h3>
                <CounterChipGrid heroes={rel.counters} onSelect={setSlug} />
              </div>
              <div className="ui-card space-y-3 p-4">
                <h3 className="text-sm font-medium text-slate-200">
                  被克制的英雄{" "}
                  <span className="text-xs text-slate-500">（{rel.counteredBy.length}）</span>
                </h3>
                <CounterChipGrid heroes={rel.counteredBy} onSelect={setSlug} />
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">請選擇一位英雄。</p>
        )}
      </section>
    </div>
  );
}
