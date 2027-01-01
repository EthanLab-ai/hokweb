// Syncs Honor of Kings Global data from Camp HOK into ./data.
import { join } from "node:path";
import { CampClient, CampDaemon } from "./lib/camp.mjs";
import { DATA_DIR, LANES, laneByName, pct, slugify, text, writeJson } from "./lib/util.mjs";

const CONCURRENCY = 5;
const RANK_TIER = 1;

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

function normalizeSkills(detail) {
  const order = (detail.strategyData?.skill ?? [])[0];
  return (order?.skillList ?? []).map((s) => ({
    id: s.skillId,
    name: s.skillName,
    icon: s.skillIcon,
    desc: text(s.skillDesc),
    video: s.skillVideo ?? s.defaultSkillVideo ?? null,
    // Camp 的 skillCd 是毫秒，換算成秒（保留一位小數）。
    cd: s.skillCd != null ? Math.round(s.skillCd / 100) / 10 : null,
    cost: s.skillCostList?.skillCost ?? null,
    passive: Boolean(s.isPassive),
    ult: Boolean(s.isUlt),
    tags: (s.skillTag ?? []).map((t) => t.name).filter(Boolean),
  }));
}

function normalizeSynergy(detail) {
  return (detail.strategyData?.combination ?? []).map((c) => ({
    heroes: (c.heroCombination ?? []).map((h) => ({ id: h.heroId, name: h.heroName, icon: h.heroIcon })),
    value: c.combinationData?.[0]?.dataValue ?? null,
    type: c.combinationType,
  }));
}

function normalizeAdjustments(detail) {
  return (detail.heroData?.adjustData ?? []).map((a) => ({
    season: a.seasonName,
    version: a.versionName,
    date: a.versionPublishTime ? String(a.versionPublishTime).slice(0, 10) : null,
    current: Boolean(a.isCurrent),
    title: text(a.adjustContent?.shortDesc),
    desc: text(a.adjustContent?.desc),
  }));
}

function normalizeHero(detail, fallback = {}) {
  const info = detail.baseInfo?.heroInfo ?? {};
  const display = detail.baseInfo?.displayData ?? {};
  const heroData = detail.heroData ?? {};
  const name = info.heroName ?? fallback.heroName;
  // Camp exposes the recommended lane as a name (recommendRoadName); match on
  // that rather than the 1-indexed recommendRoad code to avoid off-by-one.
  const lane = laneByName(info.recommendRoadName ?? fallback.recommendRoadName);
  return {
    id: info.heroId ?? fallback.heroId,
    slug: fallback.slug || slugify(name),
    name,
    role: info.mainJobName ?? fallback.mainJobName,
    roleMinor: info.minorJobName ?? fallback.minorJobName,
    laneId: lane?.id ?? null,
    lane: lane?.name ?? info.recommendRoadName ?? fallback.recommendRoadName,
    icon: info.icon ?? fallback.icon,
    cover: display.heroCover || info.cover || fallback.cover || info.icon,
    coverTop: display.heroTopCover || display.heroCover || info.cover || info.icon,
    color: display.heroCoverColor || null,
    tier: heroData.baseData?.hot ?? null,
    winRate: pct(heroData.baseData?.winRate),
    pickRate: pct(heroData.baseData?.matchRate),
    banRate: pct(heroData.baseData?.banRate),
    listedAt: heroData.heroListingTime ? String(heroData.heroListingTime).slice(0, 10) : null,
    lore: {
      region: detail.worldData?.world?.region ?? null,
      identity: detail.worldData?.world?.identity ?? null,
      height: detail.worldData?.world?.height ?? null,
      energy: detail.worldData?.world?.energy ?? null,
    },
    skills: normalizeSkills(detail),
    synergy: normalizeSynergy(detail),
    adjustments: normalizeAdjustments(detail),
  };
}

function indexEntry(h) {
  const { skills, synergy, adjustments, lore, ...rest } = h;
  return rest;
}

async function main() {
  const t0 = Date.now();
  const daemon = new CampDaemon();
  await daemon.start();
  const camp = new CampClient(daemon);
  const en = new CampClient(daemon, { lang: "en" });
  try {
    console.log("[camp] fetching hero roster…");
    const roster = await camp.getAllHeroes();
    const briefById = new Map(roster.map((h) => [h.heroId, h]));
    const ids = roster.map((h) => h.heroId);

    // English names give stable, ASCII slugs for URLs even though the site is
    // displayed in Traditional Chinese, and let us map English counter names.
    const enRoster = await en.getAllHeroes();
    const slugById = new Map(enRoster.map((h) => [h.heroId, slugify(h.heroName)]));
    const enToZh = {};
    for (const h of enRoster) {
      const zhName = briefById.get(h.heroId)?.heroName;
      if (h.heroName && zhName) enToZh[h.heroName] = zhName;
    }

    console.log(`[camp] ${ids.length} heroes; fetching details…`);

    let done = 0;
    const details = await mapPool(ids, CONCURRENCY, async (id) => {
      const d = await camp.getHeroDetail(id);
      done += 1;
      if (done % 20 === 0) console.log(`[camp]   ${done}/${ids.length}`);
      return d;
    });

    const heroes = details
      .map((d, i) =>
        normalizeHero(d, { ...briefById.get(ids[i]), slug: slugById.get(ids[i]) }),
      )
      .filter((h) => h.id && h.name)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "zh-Hant"));
    const index = heroes.map(indexEntry);

    console.log("[camp] fetching per-lane rankings…");
    // Rank list rates come back as fractions (0.54); scale to percentages.
    const rate = (v) => {
      const n = pct(v);
      return n == null ? null : Math.round(n * 10000) / 100;
    };
    const rankings = { updatedAt: new Date().toISOString(), lanes: {}, all: [] };
    const allRank = await camp.getRankings(RANK_TIER, 255);
    rankings.all = allRank.map((r) => ({
      heroId: r.heroId,
      winRate: rate(r.winRate),
      pickRate: rate(r.showRate),
      banRate: rate(r.banRate),
    }));
    for (const lane of LANES) {
      const list = await camp.getRankings(RANK_TIER, lane.id);
      rankings.lanes[lane.id] = list.map((r) => ({
        heroId: r.heroId,
        winRate: rate(r.winRate),
        pickRate: rate(r.showRate),
        banRate: rate(r.banRate),
      }));
    }

    writeJson(join(DATA_DIR, "heroes.json"), heroes);
    writeJson(join(DATA_DIR, "heroes-index.json"), index);
    writeJson(join(DATA_DIR, "hero-names.json"), enToZh);
    writeJson(join(DATA_DIR, "rankings.json"), rankings);

    console.log(`[camp] done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    return { heroes: heroes.length, syncedAt: new Date().toISOString() };
  } finally {
    daemon.close();
  }
}

main().catch((err) => {
  console.error("[camp] failed:", err);
  process.exit(1);
});
