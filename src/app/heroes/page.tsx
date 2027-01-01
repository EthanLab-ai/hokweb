import type { Metadata } from "next";
import { getHeroes } from "@/lib/data";
import HeroBrowser from "@/components/HeroBrowser";

export const metadata: Metadata = { title: "英雄圖鑑" };

export default function HeroesPage() {
  const heroes = getHeroes();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl text-slate-100">英雄圖鑑</h1>
        <p className="text-sm text-slate-400">
          依分路與職業篩選，快速比較勝率、出場率與禁用率。
        </p>
      </header>
      <HeroBrowser heroes={heroes} />
    </div>
  );
}
