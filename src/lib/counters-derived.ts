import heroesIndexJson from "../../data/heroes-index.json";
import buildsJson from "../../data/builds.json";
import heroNamesJson from "../../data/hero-names.json";
import type { HeroIndex } from "./data";
import { sortRefs, type CounterRef, type CounterRelation } from "./counters";

// 這個模組僅在伺服器端使用，且不觸及檔案系統或資料庫，
// 因此可以安全地被伺服器元件匯入而不拖入原生模組。

const heroes = heroesIndexJson as HeroIndex[];
const builds = buildsJson as Record<string, { weak: string | null }>;
const enToZh = heroNamesJson as Record<string, string>;

const heroBySlug = new Map(heroes.map((h) => [h.slug, h]));

export function heroRef(h: HeroIndex): CounterRef {
  return { id: h.id, slug: h.slug, name: h.name, icon: h.icon, tier: h.tier };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** 將 HoKStats 的英文英雄名對應回本站英雄資料。 */
function resolveHeroName(en: string): HeroIndex | undefined {
  const zh = enToZh[en] ?? en;
  const candidates = heroes.filter((h) => h.name === zh);
  if (!candidates.length) return undefined;
  if (candidates.length === 1) return candidates[0];
  const key = norm(en);
  return candidates.find((h) => norm(h.slug) === key) ?? candidates[0];
}

function dedupe(refs: CounterRef[]): CounterRef[] {
  const seen = new Set<string>();
  return refs.filter((r) => (seen.has(r.slug) ? false : (seen.add(r.slug), true)));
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

// HoKStats 只提供單向「某英雄對 X、Y 處於劣勢」的資料，這裡反推成雙向關係。
const baseCounterMap: Record<string, CounterRelation> = {};
for (const h of heroes) baseCounterMap[h.slug] = { self: heroRef(h), counters: [], counteredBy: [] };

for (const [slug, build] of Object.entries(builds)) {
  if (!heroBySlug.has(slug) || !build.weak) continue;
  for (const raw of build.weak.split(/\s+and\s+/)) {
    const target = resolveHeroName(raw.trim());
    if (!target || target.slug === slug) continue;
    baseCounterMap[slug].counteredBy.push(heroRef(target));
    baseCounterMap[target.slug].counters.push(heroRef(heroBySlug.get(slug)!));
  }
}

for (const rel of Object.values(baseCounterMap)) {
  rel.counters = sortRefs(dedupe(rel.counters));
  rel.counteredBy = sortRefs(dedupe(rel.counteredBy));
}

/** 由 builds.json 自動推導的克制關係（不含任何人工覆寫）。 */
export function getBaseCounterMap(): Record<string, CounterRelation> {
  return baseCounterMap;
}
