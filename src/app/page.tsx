import Link from "next/link";
import { getArcana, getHeroById, getHeroes, getItems, getRankings } from "@/lib/data";
import { dateTimeLabel } from "@/lib/format";
import HeroCard from "@/components/HeroCard";

const SECTIONS = [
  { href: "/heroes/", title: "英雄圖鑑", desc: "分路、勝率與完整技能資料" },
  { href: "/items/", title: "裝備圖鑑", desc: "分類、價格與裝備效果" },
  { href: "/arcana/", title: "銘文大全", desc: "紅綠藍三色銘文與屬性" },
  { href: "/trends/", title: "每日趨勢", desc: "各分路勝率／出場率排行" },
];

export default function HomePage() {
  const heroes = getHeroes();
  const items = getItems();
  const arcana = getArcana();
  const rankings = getRankings();

  const topWin = [...rankings.all]
    .filter((r) => r.winRate != null)
    .sort((a, b) => (b.winRate ?? 0) - (a.winRate ?? 0))
    .slice(0, 10)
    .map((r) => getHeroById(r.heroId))
    .filter((h) => h != null);

  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <div className="space-y-3">
          <p className="text-sm tracking-[0.2em] text-gold-500">HONOR OF KINGS · 國際服</p>
          <h1 className="font-display text-3xl leading-tight text-slate-100 sm:text-4xl">
            王者榮耀國際服 資料庫
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            整合英雄技能、銘文搭配與每日勝率排行。數據即時抓取，非靜態快照。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="ui-chip">英雄 {heroes.length}</span>
          <span className="ui-chip">裝備 {items.length}</span>
          <span className="ui-chip">銘文 {arcana.length}</span>
          <span className="ui-chip">更新於 {dateTimeLabel(rankings.updatedAt)}</span>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="ui-card p-4 transition-colors hover:border-gold-500/50"
          >
            <div className="text-sm font-medium text-slate-100">{s.title}</div>
            <div className="mt-1 text-xs leading-relaxed text-slate-500">{s.desc}</div>
          </Link>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl text-slate-100">勝率排行</h2>
            <p className="text-xs text-slate-500">本週全分路勝率前十</p>
          </div>
          <Link href="/trends/" className="text-xs text-gold-500 hover:text-gold-400">
            查看完整趨勢 →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topWin.map((h) => (
            <HeroCard key={h.id} hero={h} />
          ))}
        </div>
      </section>
    </div>
  );
}
