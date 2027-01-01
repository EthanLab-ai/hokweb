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

