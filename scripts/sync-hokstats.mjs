// Syncs item / arcana catalogs and per-hero builds from HoKStats.gg.
// Camp HOK does not expose builds or an item/arcana catalog, so this second
// source fills those gaps (the same split the reference site uses).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as OpenCC from "opencc-js";
import { DATA_DIR, writeJson } from "./lib/util.mjs";

// HoKStats only exposes English names, so we pull the official Simplified
// Chinese catalog and convert it to Traditional Chinese for display.
const ZH_ITEM_URL = "https://pvp.qq.com/web201605/js/item.json";
const toTW = OpenCC.Converter({ from: "cn", to: "tw" });

const BASE = "https://hokstats.gg";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
const CONCURRENCY = 6;

async function getHtml(path) {
  const res = await fetch(BASE + path, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.text();
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const i = cursor++;
        try {
          out[i] = await fn(items[i], i);
        } catch (e) {
          const label = typeof items[i] === "object" ? JSON.stringify(items[i]).slice(0, 60) : items[i];
          console.warn(`  ! ${label}: ${e.message}`);
          out[i] = null;
        }
      }
    }),
  );
  return out;
}

function decode(s) {
  return String(s ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&rarr;/g, "→")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ldBlocks(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      out.push(JSON.parse(m[1]));
    } catch { /* ignore malformed */ }
  }
  return out;
}

// ---------- official Simplified Chinese catalog ----------

function zhDesc(html) {
  return String(html ?? "")
    .replace(/<\/p>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchZhItems() {
  const res = await fetch(ZH_ITEM_URL, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`${ZH_ITEM_URL} -> ${res.status}`);
  const arr = JSON.parse(await res.text());
  const map = new Map();
  for (const it of arr) {
    map.set(it.item_id, {
      name: toTW(it.item_name),
      stat: zhDesc(toTW(it.des1 || "")),
    });
  }
  return map;
}

// ---------- items ----------

// hokstats.gg is missing a few items (no page / absent from its list); keep
// filling them in from the official catalog so a re-sync doesn't drop them.
const SUPPLEMENT_ITEMS = [
  {
    id: 1753,
    name: "近衛·奔狼",
    image: "https://game.gtimg.cn/images/yxzj/img201606/itemimg/1753.jpg",
    category: "support",
    effect: "+1200生命值 +7.5%移速",
    price: 2080,
    tier: 3,
  },
];

function parseItem(id, html, zh) {
  const blocks = ldBlocks(html);
  const thing = blocks.find((b) => b["@type"] === "Thing");
  const faq = blocks.find((b) => b["@type"] === "FAQPage");
  const zhItem = zh.get(id);
  const item = {
    id,
    name: zhItem?.name ?? thing?.name ?? `Item ${id}`,
    image: thing?.image ?? `${BASE}/items/${id}.png`,
    category: null,
    effect: zhItem?.stat || null,
    price: null,
    tier: null,
  };
  for (const q of faq?.mainEntity ?? []) {
    const a = decode(q.acceptedAnswer?.text ?? "");
    let m;
    if ((m = a.match(/is an? ([a-zA-Z ]+?) item/i))) item.category = m[1].trim().toLowerCase();
    if ((m = a.match(/costs\s+([\d,]+)\s+gold/i))) item.price = parseInt(m[1].replace(/,/g, ""), 10);
    if ((m = a.match(/tier\s+(\d+)\s+item/i))) item.tier = parseInt(m[1], 10);
    if (!item.effect && (m = a.match(/Honor of Kings\.\s*(.+)$/i)) && /item in Honor of Kings/i.test(a)) item.effect = m[1].trim();
  }
  return item;
}

async function syncItems() {
  console.log("[hokstats] items…");
  const zh = await fetchZhItems();
  const listHtml = await getHtml("/items/");
  // The list page's JSON-LD ItemList is capped, so scrape every item link.
  const ids = [
    ...new Set([...listHtml.matchAll(/href="\/items\/(\d+)\/?"/g)].map((m) => parseInt(m[1], 10))),
  ].filter(Boolean);
  const items = (
    await mapPool(ids, CONCURRENCY, async (id) => parseItem(id, await getHtml(`/items/${id}/`), zh))
  ).filter(Boolean);
  const have = new Set(items.map((i) => i.id));
  for (const extra of SUPPLEMENT_ITEMS) if (!have.has(extra.id)) items.push(extra);
  items.sort((a, b) => a.name.localeCompare(b.name, "zh-Hant"));
  writeJson(join(DATA_DIR, "items.json"), items);
  return items.length;
}

// ---------- arcana ----------

function runeColorMap(html) {
  // Arcana are grouped under "Red/Green/Blue Arcana" section headings; assign
  // each rune to the color of the heading that precedes it.
  const marks = [
    [html.indexOf("Red Arcana"), "red"],
    [html.indexOf("Green Arcana"), "green"],
    [html.indexOf("Blue Arcana"), "blue"],
  ]
    .filter(([i]) => i >= 0)
    .sort((a, b) => a[0] - b[0]);
  const map = {};
  marks.forEach(([start, color], k) => {
    const end = k + 1 < marks.length ? marks[k + 1][0] : html.length;
    for (const m of html.slice(start, end).matchAll(/id="rune-(\d+)"/g)) map[m[1]] = color;
  });
  return map;
}

// zh-TW arcana names (from the reference site), keyed by rune id.
const ARCANA_ZH = {
  1519: "禍源", 1505: "紛爭", 1512: "宿命", 1503: "傳承", 1504: "異變",
  1514: "夢魘", 1517: "凶兆", 1520: "紅月", 1501: "聖人", 1510: "無雙",
  2503: "貪婪", 2506: "獸痕", 2515: "調和", 2520: "狩獵", 2501: "長生",
  2510: "冥想", 2511: "繁榮", 2504: "奪萃", 2512: "輪迴", 2517: "隱匿",
  3516: "憐憫", 3514: "鷹眼", 3503: "均衡", 3515: "心眼", 3518: "回聲",
  3511: "獻祭", 3509: "虛空",
};

const ATTR_ZH = {
  "Critical Damage": "暴擊效果",
  "Critical Rate": "暴擊率",
  "Physical Lifesteal": "物理吸血",
  "Physical Attack": "物理攻擊",
  "Physical Pierce": "物理穿透",
  "Physical Defense": "物理防禦",
  "Magical Lifesteal": "法術吸血",
  "Magical Attack": "法術攻擊",
  "Magical Pierce": "法術穿透",
  "Magical Defense": "法術防禦",
  "Attack Speed": "攻擊速度",
  "Max Health": "最大生命",
  "Health Recovery": "每5秒回血",
  "Movement Speed": "移動速度",
  "Cooldown Reduction": "冷卻縮減",
};

function zhStats(s) {
  let out = String(s ?? "");
  for (const en of Object.keys(ATTR_ZH).sort((a, b) => b.length - a.length)) {
    out = out.split(en).join(ATTR_ZH[en]);
  }
  return out.replace(/\s*(?=[+\-])/g, "").replace(/\s+/g, " ").trim();
}

async function syncArcana() {
  console.log("[hokstats] arcana…");
  const html = await getHtml("/arcana/");
  const colorMap = runeColorMap(html);
  const runes = [];
  const re =
    /<li id="rune-(\d+)"[\s\S]*?<img src="(\/arcana\/\d+\.png)" alt="Lvl (\d+): [^"]*"[\s\S]*?<h3[^>]*>([^<]+)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g;
  for (const m of html.matchAll(re)) {
    const id = parseInt(m[1], 10);
    runes.push({
      id,
      icon: BASE + m[2],
      level: parseInt(m[3], 10),
      name: ARCANA_ZH[id] ?? decode(m[4]),
      color: colorMap[m[1]] ?? null,
      stats: zhStats(decode(m[5])),
    });
  }
  const order = { red: 0, green: 1, blue: 2 };
  runes.sort((a, b) => (order[a.color] ?? 9) - (order[b.color] ?? 9) || a.name.localeCompare(b.name, "zh-Hant"));
  writeJson(join(DATA_DIR, "arcana.json"), runes);
  return runes.length;
}

// ---------- hero builds ----------

function parseHeroPage(html) {
  const meta = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const desc = decode(meta);
  const tier = desc.match(/,\s*([SABCD]\+?)\s*tier/i)?.[1] ?? null;
  const weak = desc.match(/Weak against ([^.]+)\./i)?.[1] ?? null;
  const strong = desc.match(/Strong against ([^.]+)\./i)?.[1] ?? null;

  const start = html.indexOf("<!-- Build -->");
  const end = start >= 0 ? html.indexOf("</section>", start) : -1;
  const section = start >= 0 && end > start ? html.slice(start, end) : "";
  const cards = section.split('<div class="ui-card">').slice(1);
  const builds = cards
    .map((c) => {
      const title = decode(c.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? "");
      const badge = decode(c.match(/rounded-full[^>]*>([^<]+)<\/span>/)?.[1] ?? "");
      const note = decode(c.match(/leading-relaxed mt-1">([\s\S]*?)<\/p>/)?.[1] ?? "");
      const items = [...c.matchAll(/href="\/items\/(\d+)\/"[^>]*title="([^"]*)"/g)].map((m) => {
        const label = decode(m[2]);
        const price = parseInt(label.match(/\((\d+)\s*gold\)/)?.[1] ?? "0", 10) || null;
        return { id: parseInt(m[1], 10), name: label.replace(/\s*\(.*\)\s*$/, ""), price };
      });
      const seen = new Set();
      const unique = items.filter((it) => !seen.has(it.id) && seen.add(it.id));
      return { title, badge, note, items: unique };
    })
    .filter((b) => b.items.length);

  return { tier, weak, strong, builds };
}

async function syncBuilds() {
  console.log("[hokstats] hero builds…");
  const index = JSON.parse(readFileSync(join(DATA_DIR, "heroes-index.json"), "utf8"));
  // Map our slug -> HoKStats slug (they differ, e.g. luban-no7 vs luban-no-7).
  const listHtml = await getHtml("/heroes/");
  const statsSlugs = [
    ...new Set([...listHtml.matchAll(/href="\/heroes\/([a-z0-9-]+)\/?"/g)].map((m) => m[1])),
  ];
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const statsByNorm = new Map(statsSlugs.map((s) => [norm(s), s]));

  const out = {};
  let ok = 0;
  await mapPool(index, CONCURRENCY, async (h) => {
    const statsSlug = statsByNorm.get(norm(h.slug)) || h.slug;
    const html = await getHtml(`/heroes/${statsSlug}/`);
    out[h.slug] = parseHeroPage(html);
    ok += 1;
    if (ok % 25 === 0) console.log(`  ${ok}/${index.length}`);
  });
  writeJson(join(DATA_DIR, "builds.json"), out);
  return ok;
}

async function main() {
  const t0 = Date.now();
  const items = await syncItems();
  const arcana = await syncArcana();
  const builds = await syncBuilds();
  console.log(`[hokstats] done in ${((Date.now() - t0) / 1000).toFixed(1)}s (items=${items} arcana=${arcana} builds=${builds})`);
  return { items, arcana, builds };
}

main().catch((e) => {
  console.error("[hokstats] failed:", e);
  process.exit(1);
});
