"use client";

import { useMemo, useState } from "react";
import { LANES, ROLE_ZH, type HeroIndex } from "@/lib/data";
import HeroCard from "./HeroCard";

type SortKey = "win" | "pick" | "ban" | "name";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "win", label: "勝率" },
  { key: "pick", label: "出場率" },
  { key: "ban", label: "禁用率" },
  { key: "name", label: "名稱" },
];

const rateKey: Record<SortKey, keyof HeroIndex | null> = {
  win: "winRate",
  pick: "pickRate",
  ban: "banRate",
  name: null,
};

export default function HeroBrowser({ heroes }: { heroes: HeroIndex[] }) {
  const [lane, setLane] = useState<number | "all">("all");
  const [role, setRole] = useState<string>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("win");

  const roles = useMemo(
    () => [...new Set(heroes.map((h) => h.role).filter(Boolean))].sort(),
    [heroes],
  );

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const laneEn = LANES.find((l) => l.id === lane)?.en;
    const key = rateKey[sort];
    return heroes
      .filter((h) => lane === "all" || h.laneId === lane || (h.laneId == null && h.lane === laneEn))
      .filter((h) => role === "all" || h.role === role)
      .filter((h) => !needle || h.name.toLowerCase().includes(needle))
      .sort((a, b) => {
        if (!key) return a.name.localeCompare(b.name);
        return ((b[key] as number) ?? 0) - ((a[key] as number) ?? 0);
      });
  }, [heroes, lane, role, q, sort]);

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <FilterButton active={lane === "all"} onClick={() => setLane("all")}>
            全部分路
          </FilterButton>
          {LANES.map((l) => (
            <FilterButton key={l.id} active={lane === l.id} onClick={() => setLane(l.id)}>
              {l.name}
            </FilterButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterButton active={role === "all"} onClick={() => setRole("all")}>
            全職業
          </FilterButton>
          {roles.map((r) => (
            <FilterButton key={r} active={role === r} onClick={() => setRole(r)}>
              {ROLE_ZH[r] ?? r}
            </FilterButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋英雄名稱"
            className="h-9 w-56 rounded-md border border-ink-700/70 bg-ink-900 px-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-gold-500/50"
          />
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>排序</span>
            <div className="flex items-center gap-1">
              {SORTS.map((s) => (
                <FilterButton key={s.key} active={sort === s.key} onClick={() => setSort(s.key)}>
                  {s.label}
                </FilterButton>
              ))}
            </div>
          </div>
          <span className="ml-auto text-xs text-slate-500">共 {list.length} 位英雄</span>
        </div>
      </div>

      {list.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((h) => (
            <HeroCard key={h.id} hero={h} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-slate-500">沒有符合條件的英雄。</p>
      )}
    </div>
  );
}

function FilterButton({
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
