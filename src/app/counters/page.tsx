import type { Metadata } from "next";
import { getHeroes } from "@/lib/data";
import { getCounterMap } from "@/lib/counters-store";
import type { CounterRef } from "@/lib/counters";
import CounterExplorer from "@/components/CounterExplorer";

export const metadata: Metadata = { title: "克制鏈" };

// 克制關係可從後台即時編輯，因此此頁改為每次請求即時渲染。
export const dynamic = "force-dynamic";

export default function CountersPage() {
  const map = getCounterMap();
  const heroes: CounterRef[] = getHeroes()
    .map((h) => ({ id: h.id, slug: h.slug, name: h.name, icon: h.icon, tier: h.tier }))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-Hant"));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl text-slate-100">克制鏈</h1>
        <p className="text-sm text-slate-400">
          瀏覽英雄之間的克制關係，點擊任一英雄即可追蹤延伸的克制鏈路。
        </p>
      </header>
      <CounterExplorer heroes={heroes} map={map} />
    </div>
  );
}
