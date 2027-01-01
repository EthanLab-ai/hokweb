import { readCounterOverrides } from "./db";
import { getBaseCounterMap, refsFromSlugs } from "./counters-derived";
import type { CounterLists, CounterRelation } from "./counters";

/** 目前資料庫中的克制關係覆寫。 */
export function getCounterOverrides(): Record<string, CounterLists> {
  return readCounterOverrides();
}

/** 自動推導結果 + 資料庫覆寫，合併後的完整克制關係圖。 */
export function getCounterMap(): Record<string, CounterRelation> {
  const base = getBaseCounterMap();
  const overrides = readCounterOverrides();

  const map: Record<string, CounterRelation> = {};
  for (const [slug, rel] of Object.entries(base)) {
    map[slug] = { self: rel.self, counters: rel.counters, counteredBy: rel.counteredBy };
  }

  for (const [slug, ov] of Object.entries(overrides)) {
    const rel = map[slug];
    if (!rel) continue;
    rel.counters = refsFromSlugs(ov.counters);
    rel.counteredBy = refsFromSlugs(ov.counteredBy);
  }

  return map;
}

export function getCounters(slug: string): CounterRelation | undefined {
  return getCounterMap()[slug];
}
