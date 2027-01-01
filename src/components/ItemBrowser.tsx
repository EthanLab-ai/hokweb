"use client";

import { useMemo, useState } from "react";
import { ITEM_CATEGORY_ZH, type Item } from "@/lib/data";
import { number } from "@/lib/format";

// Display/ordering of categories; items are grouped by these, then by level.
const CAT_ORDER = ["attack", "magic", "defense", "movement", "jungle", "support"];

const CAT_ACCENT: Record<string, string> = {
  attack: "border-rose-400/40 bg-rose-400/10 text-rose-200",
  magic: "border-violet-400/40 bg-violet-400/10 text-violet-200",
  defense: "border-sky-400/40 bg-sky-400/10 text-sky-200",
  movement: "border-gold-400/40 bg-gold-400/10 text-gold-300",
  jungle: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  support: "border-jade-400/40 bg-jade-400/10 text-jade-400",
};

const catRank = (c?: string | null) => {
  const i = CAT_ORDER.indexOf(c ?? "");
  return i < 0 ? CAT_ORDER.length : i;
};

export default function ItemBrowser({ items }: { items: Item[] }) {
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");

  const cats = useMemo(() => {
    const present = new Set(items.map((i) => i.category).filter(Boolean) as string[]);
    const known = CAT_ORDER.filter((c) => present.has(c));
    const extra = [...present].filter((c) => !CAT_ORDER.includes(c)).sort();
    return [...known, ...extra];
  }, [items]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => cat === "all" || i.category === cat)
      .filter((i) => !needle || i.name.toLowerCase().includes(needle))
      .sort(
        (a, b) =>
          catRank(a.category) - catRank(b.category) ||
          (a.tier ?? 99) - (b.tier ?? 99) ||
          (a.price ?? 0) - (b.price ?? 0),
      );
  }, [items, cat, q]);

  // Split into consecutive groups (same category + same level) so a divider
  // line can visibly separate each level from low to high.
  const groups = useMemo(() => {
    const out: { category: string | null; tier: number | null; items: Item[] }[] = [];
    for (const item of list) {
      const last = out[out.length - 1];
      if (last && last.category === item.category && last.tier === item.tier) {
        last.items.push(item);
      } else {
        out.push({ category: item.category, tier: item.tier, items: [item] });
      }
    }
    return out;
  }, [list]);

  return (
    <div className="space-y-4">
      <div className="ui-card flex flex-wrap items-center gap-2 p-3">
        <FilterButton active={cat === "all"} onClick={() => setCat("all")}>
          全部
        </FilterButton>
        {cats.map((c) => (
          <FilterButton key={c} active={cat === c} onClick={() => setCat(c)}>
            {ITEM_CATEGORY_ZH[c] ?? c}
          </FilterButton>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋裝備"
            className="h-9 w-52 rounded-md border border-ink-700/70 bg-ink-900 px-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-gold-500/50"
          />
          <span className="text-xs text-slate-500">共 {list.length} 件</span>
        </div>
      </div>

      {cat === "all" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group, i) => (
            <section key={`${group.category}-${group.tier}`} className="space-y-3">
              {i > 0 && <div className="border-t border-ink-700/70" />}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemCard({ item }: { item: Item }) {
  const accent =
    CAT_ACCENT[item.category ?? ""] ?? "border-ink-700/70 bg-ink-850 text-slate-300";
  return (
    <div className="ui-card flex gap-3 p-3 transition-colors hover:border-gold-500/40">
      <img
        src={item.image}
        alt={item.name}
        width={56}
        height={56}
        loading="lazy"
        className="h-14 w-14 shrink-0 rounded-md border border-ink-700/60 bg-ink-850 object-contain p-1"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-medium text-slate-100">{item.name}</span>
          <span className="shrink-0 text-xs font-medium text-gold-400">
            {number(item.price)} 金幣
          </span>
        </div>
        <span className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[11px] ${accent}`}>
          {ITEM_CATEGORY_ZH[item.category ?? ""] ?? item.category ?? "—"}
        </span>
        {item.effect && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
            {item.effect}
          </p>
        )}
      </div>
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
