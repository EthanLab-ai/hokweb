import heroesIndexJson from "../../data/heroes-index.json";
import heroesJson from "../../data/heroes.json";
import itemsJson from "../../data/items.json";
import arcanaJson from "../../data/arcana.json";
import buildsJson from "../../data/builds.json";
import heroNamesJson from "../../data/hero-names.json";
import rankingsJson from "../../data/rankings.json";

export type { CounterRef, CounterLists, CounterRelation } from "./counters";

export type HeroIndex = {
  id: number;
  slug: string;
  name: string;
  role: string;
  roleMinor: string;
  laneId: number | null;
  lane: string;
  icon: string;
  cover: string;
  coverTop: string;
  color: string | null;
  tier: string | null;
  winRate: number | null;
  pickRate: number | null;
  banRate: number | null;
  listedAt: string | null;
};

export type Skill = {
  id: number;
  name: string;
  icon: string;
  desc: string;
  video: string | null;
  cd: number | null;
  cost: number | null;
  passive: boolean;
  ult: boolean;
  tags: string[];
};

export type Synergy = {
  heroes: { id: number; name: string; icon: string }[];
  value: string | null;
  type: number;
};

export type Adjustment = {
  season: string;
  version: string;
  date: string | null;
  current: boolean;
  title: string;
  desc: string;
};

export type HeroDetail = HeroIndex & {
  lore: {
    region: string | null;
    identity: string | null;
    height: string | null;
    energy: string | null;
  };
  skills: Skill[];
  synergy: Synergy[];
  adjustments: Adjustment[];
};

export type Item = {
  id: number;
  name: string;
  image: string;
  category: string | null;
  effect: string | null;
  price: number | null;
  tier: number | null;
};

export type Arcana = {
  id: number;
  icon: string;
  level: number;
  name: string;
  color: string | null;
  stats: string;
};

export type BuildItem = { id: number; name: string; price: number | null };
export type Build = { title: string; badge: string; note: string; items: BuildItem[] };
export type HeroBuild = {
  tier: string | null;
  weak: string | null;
  strong: string | null;
  builds: Build[];
};

export type RankEntry = {
  heroId: number;
  winRate: number | null;
  pickRate: number | null;
  banRate: number | null;
};

export type Rankings = {
  updatedAt: string;
  lanes: Record<string, RankEntry[]>;
  all: RankEntry[];
};

export const LANES = [
  { id: 0, slug: "clash", name: "對抗路", en: "Clash Lane" },
  { id: 1, slug: "mid", name: "中路", en: "Mid Lane" },
  { id: 2, slug: "farm", name: "發育路", en: "Farm Lane" },
  { id: 3, slug: "jungle", name: "打野", en: "Jungle" },
  { id: 4, slug: "roam", name: "遊走", en: "Roaming" },
] as const;

export const ROLE_ZH: Record<string, string> = {
  Fighter: "戰士",
  Tank: "坦克",
  Mage: "法師",
  Marksman: "射手",
  Assassin: "刺客",
  Support: "輔助",
};

export const ITEM_CATEGORY_ZH: Record<string, string> = {
  attack: "攻擊",
  magic: "法術",
  defense: "防禦",
  movement: "移動",
  jungle: "打野",
  support: "輔助",
};

export const ARCANA_COLOR_ZH: Record<string, string> = {
  red: "紅色",
  green: "綠色",
  blue: "藍色",
};

const heroes = heroesIndexJson as HeroIndex[];
const details = heroesJson as HeroDetail[];
const detailBySlug = new Map(details.map((h) => [h.slug, h]));
const items = itemsJson as Item[];
const itemsById = new Map(items.map((i) => [i.id, i]));
const arcana = arcanaJson as Arcana[];
const builds = buildsJson as Record<string, HeroBuild>;
const rankings = rankingsJson as Rankings;
const enToZh = heroNamesJson as Record<string, string>;

/** Translate an English hero name (e.g. from the community item source) to Chinese. */
export function zhHeroName(name: string): string {
  return enToZh[name] ?? name;
}

export function getHeroes(): HeroIndex[] {
  return heroes;
}

export function getHero(slug: string): HeroDetail | undefined {
  return detailBySlug.get(slug);
}

export function getHeroById(id: number): HeroIndex | undefined {
  return heroes.find((h) => h.id === id);
}

export function getBuild(slug: string): HeroBuild | undefined {
  return builds[slug];
}

export function getItems(): Item[] {
  return items;
}

export function getItem(id: number): Item | undefined {
  return itemsById.get(id);
}

export function getArcana(): Arcana[] {
  return arcana;
}

export function getRankings(): Rankings {
  return rankings;
}

/** Resolve the lane metadata for a hero, falling back to matching by name. */
export function heroLane(hero: HeroIndex) {
  return (
    LANES.find((l) => l.id === hero.laneId) ?? LANES.find((l) => l.en === hero.lane) ?? null
  );
}

export function laneLabel(hero: HeroIndex): string {
  return heroLane(hero)?.name ?? hero.lane ?? "—";
}
