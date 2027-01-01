export type CounterRef = {
  id: number;
  slug: string;
  name: string;
  icon: string;
  tier: string | null;
};

export type CounterRelation = {
  /** The hero this relation belongs to. */
  self: CounterRef;
  /** Heroes this hero beats (they are weak against it). */
  counters: CounterRef[];
  /** Heroes that beat this hero (it is weak against them). */
  counteredBy: CounterRef[];
};

/** Slug lists used for manual overrides (matches counter-overrides.json). */
export type CounterLists = { counters: string[]; counteredBy: string[] };

const TIER_RANK: Record<string, number> = { "S+": 0, S: 1, A: 2, B: 3, C: 4, D: 5 };

export function sortRefs(refs: CounterRef[]): CounterRef[] {
  return [...refs].sort(
    (a, b) =>
      (TIER_RANK[a.tier ?? ""] ?? 9) - (TIER_RANK[b.tier ?? ""] ?? 9) ||
      a.name.localeCompare(b.name, "zh-Hant"),
  );
}
