import heroesIndexJson from "../../data/heroes-index.json";
import type { HeroIndex } from "./data";
import type { CounterRef, CounterRelation } from "./counters";

// 這個模組僅在伺服器端使用，且不觸及檔案系統或資料庫，
// 因此可以安全地被伺服器元件匯入而不拖入原生模組。

const heroes = heroesIndexJson as HeroIndex[];

const heroBySlug = new Map(heroes.map((h) => [h.slug, h]));

export function heroRef(h: HeroIndex): CounterRef {
  return { id: h.id, slug: h.slug, name: h.name, icon: h.icon, tier: h.tier };
}

/** 將 slug 列表轉為英雄參照（自動去重、忽略不存在的 slug）。 */
export function refsFromSlugs(slugs: string[]): CounterRef[] {
  const seen = new Set<string>();
  const out: CounterRef[] = [];
  for (const s of slugs) {
    const h = heroBySlug.get(s);
    if (!h || seen.has(s)) continue;
    seen.add(s);
    out.push(heroRef(h));
  }
  return out;
}

// 克制關係改為完全由後台人工維護（外部資料來源不準，不再自動推導）。
// 這裡只為每位英雄建立空白節點，同時作為後台存檔的 slug 白名單。
const baseCounterMap: Record<string, CounterRelation> = {};
for (const h of heroes) {
  baseCounterMap[h.slug] = { self: heroRef(h), counters: [], counteredBy: [] };
}

/** 克制關係的基礎對照表（關係一律為空，僅提供英雄節點與白名單）。 */
export function getBaseCounterMap(): Record<string, CounterRelation> {
  return baseCounterMap;
}
