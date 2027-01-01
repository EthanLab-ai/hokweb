import type { Metadata } from "next";
import { getHeroes, getRankings } from "@/lib/data";
import { dateTimeLabel } from "@/lib/format";
import TrendsTable from "@/components/TrendsTable";

export const metadata: Metadata = { title: "每日趨勢" };

export default function TrendsPage() {
  const rankings = getRankings();
  const heroes = getHeroes();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl text-slate-100">每日趨勢</h1>
        <p className="text-sm text-slate-400">
          各分路英雄勝率、出場率與禁用率排行。更新於 {dateTimeLabel(rankings.updatedAt)}。
        </p>
      </header>
      <TrendsTable rankings={rankings} heroes={heroes} />
    </div>
  );
}
