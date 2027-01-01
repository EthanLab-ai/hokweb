import type { Metadata } from "next";
import { ARCANA_COLOR_ZH, getArcana } from "@/lib/data";

export const metadata: Metadata = { title: "銘文大全" };

const ORDER = ["red", "green", "blue"] as const;
const DOT: Record<string, string> = {
  red: "bg-red-500",
  green: "bg-emerald-500",
  blue: "bg-sky-500",
};

export default function ArcanaPage() {
  const arcana = getArcana();
  const groups = ORDER.map((color) => ({
    color,
    runes: arcana.filter((r) => r.color === color),
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-2xl text-slate-100">銘文大全</h1>
        <p className="text-sm text-slate-400">
          共 {arcana.length} 種五級銘文，依攻擊、生存與功能三色分類。
        </p>
      </header>

      {groups.map(({ color, runes }) =>
        runes.length ? (
          <section key={color} className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg text-slate-100">
              <span className={`h-2.5 w-2.5 rounded-full ${DOT[color]}`} />
              {ARCANA_COLOR_ZH[color]}銘文
              <span className="text-xs font-normal text-slate-500">{runes.length} 種</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {runes.map((r) => (
                <div key={r.id} className="ui-card flex gap-3 p-3">
                  <img
                    src={r.icon}
                    alt={r.name}
                    width={52}
                    height={52}
                    loading="lazy"
                    className="h-[52px] w-[52px] shrink-0 rounded-md border border-ink-700/60 bg-ink-850 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-slate-100">{r.name}</span>
                      <span className="shrink-0 rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">
                        Lv {r.level}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{r.stats}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null,
      )}
    </div>
  );
}
