import type { Metadata } from "next";
import { getItems } from "@/lib/data";
import ItemBrowser from "@/components/ItemBrowser";

export const metadata: Metadata = { title: "裝備圖鑑" };

export default function ItemsPage() {
  const items = getItems();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl text-slate-100">裝備圖鑑</h1>
        <p className="text-sm text-slate-400">
          共 {items.length} 件裝備，依分類瀏覽售價、等級與效果。
        </p>
      </header>
      <ItemBrowser items={items} />
    </div>
  );
}
