import Database from "better-sqlite3";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { CounterLists } from "./counters";

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "app.db");

let db: Database.Database | null = null;

function open(): Database.Database {
  if (db) return db;

  mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const instance = new Database(DB_PATH);
  instance.pragma("journal_mode = WAL");

  const fresh =
    !instance
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'counter_overrides'")
      .get();

  instance.exec(`
    CREATE TABLE IF NOT EXISTS counter_overrides (
      slug TEXT PRIMARY KEY,
      counters TEXT NOT NULL,
      countered_by TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT
    );
  `);

  // 首次建立資料表時，才由舊的 JSON 覆寫檔播種（之後一律以資料庫為準）。
  if (fresh) seed(instance);

  db = instance;
  return db;
}

function seed(instance: Database.Database) {
  try {
    const file = path.join(process.cwd(), "data", "counter-overrides.json");
    if (!existsSync(file)) return;
    const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, Partial<CounterLists>>;
    const rows = Object.entries(raw).filter(([slug]) => Boolean(slug));
    if (!rows.length) return;
    const insert = instance.prepare(
      "INSERT OR REPLACE INTO counter_overrides (slug, counters, countered_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)",
    );
    const now = new Date().toISOString();
    const tx = instance.transaction((entries: [string, Partial<CounterLists>][]) => {
      for (const [slug, ov] of entries) {
        insert.run(slug, JSON.stringify(ov.counters ?? []), JSON.stringify(ov.counteredBy ?? []), now, "seed");
      }
    });
    tx(rows);
  } catch {
    // 種子檔缺失或格式錯誤時略過，之後仍可從後台建立。
  }
}

function parseList(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** 讀取後台儲存的克制關係覆寫（slug → 雙向列表）。 */
export function readCounterOverrides(): Record<string, CounterLists> {
  const rows = open()
    .prepare("SELECT slug, counters, countered_by FROM counter_overrides")
    .all() as { slug: string; counters: string; countered_by: string }[];

  const out: Record<string, CounterLists> = {};
  for (const row of rows) {
    out[row.slug] = {
      counters: parseList(row.counters),
      counteredBy: parseList(row.countered_by),
    };
  }
  return out;
}

/** 以傳入的內容整批取代覆寫表。 */
export function replaceCounterOverrides(
  overrides: Record<string, CounterLists>,
  updatedBy: string,
): void {
  const instance = open();
  const insert = instance.prepare(
    "INSERT OR REPLACE INTO counter_overrides (slug, counters, countered_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)",
  );
  const now = new Date().toISOString();
  const tx = instance.transaction((entries: [string, CounterLists][]) => {
    instance.prepare("DELETE FROM counter_overrides").run();
    for (const [slug, lists] of entries) {
      insert.run(slug, JSON.stringify(lists.counters), JSON.stringify(lists.counteredBy), now, updatedBy);
    }
  });
  tx(Object.entries(overrides));
}
