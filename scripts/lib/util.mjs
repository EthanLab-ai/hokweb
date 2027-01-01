import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DATA_DIR = join(ROOT, "data");

export const LANES = [
  { id: 0, slug: "clash", name: "對抗路", nameEn: "Clash Lane" },
  { id: 1, slug: "mid", name: "中路", nameEn: "Mid Lane" },
  { id: 2, slug: "farm", name: "發育路", nameEn: "Farm Lane" },
  { id: 3, slug: "jungle", name: "打野", nameEn: "Jungle" },
  { id: 4, slug: "roam", name: "遊走", nameEn: "Roaming" },
];

export const ROLE_ZH = {
  Fighter: "戰士",
  Tank: "坦克",
  Mage: "法師",
  Marksman: "射手",
  Assassin: "刺客",
  Support: "輔助",
};

export function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function pct(value) {
  if (value == null) return null;
  const n = typeof value === "number" ? value : parseFloat(String(value).replace("%", ""));
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100) / 100;
}

export function text(s) {
  if (!s) return "";
  return String(s)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function writeJson(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
  console.log(`  wrote ${file.replace(ROOT + "\\", "").replace(ROOT + "/", "")}`);
}

export function laneByName(name) {
  return LANES.find((l) => l.name === name || l.nameEn === name) ?? null;
}
