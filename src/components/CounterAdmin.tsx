"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CounterLists, CounterRef } from "@/lib/counters";

type RefMap = Record<string, { counters: string[]; counteredBy: string[] }>;
type Working = Record<string, CounterLists>;

function resolveWorking(base: RefMap, overrides: Record<string, CounterLists>): Working {
  const out: Working = {};
  for (const [slug, rel] of Object.entries(base)) {
    const ov = overrides[slug];
    out[slug] = ov
      ? { counters: [...ov.counters], counteredBy: [...ov.counteredBy] }
      : { counters: [...rel.counters], counteredBy: [...rel.counteredBy] };
  }
  return out;
}

function dedupe(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((s) => (seen.has(s) ? false : (seen.add(s), true)));
}

/** a counters b */
function link(ws: Working, a: string, b: string): Working {
  if (!ws[a] || !ws[b] || a === b) return ws;
  return {
    ...ws,
    [a]: { ...ws[a], counters: dedupe([...ws[a].counters, b]) },
    [b]: { ...ws[b], counteredBy: dedupe([...ws[b].counteredBy, a]) },
  };
}

function unlink(ws: Working, a: string, b: string): Working {
  if (!ws[a] || !ws[b]) return ws;
  return {
    ...ws,
    [a]: { ...ws[a], counters: ws[a].counters.filter((s) => s !== b) },
    [b]: { ...ws[b], counteredBy: ws[b].counteredBy.filter((s) => s !== a) },
  };
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((s) => set.has(s)) && new Set(b).size === set.size;
}

function diffMap(a: Working, b: Working): Record<string, CounterLists> {
  const out: Record<string, CounterLists> = {};
  for (const [slug, cur] of Object.entries(a)) {
    const ref = b[slug];
    if (!ref) continue;
    if (!sameSet(cur.counters, ref.counters) || !sameSet(cur.counteredBy, ref.counteredBy)) {
      out[slug] = { counters: cur.counters, counteredBy: cur.counteredBy };
    }
  }
  return out;
}

export default function CounterAdmin({
  heroes,
  base,
  overrides,
}: {
  heroes: CounterRef[];
  base: RefMap;
  overrides: Record<string, CounterLists>;
}) {
  const router = useRouter();

  const [working, setWorking] = useState<Working>(() => resolveWorking(base, overrides));
  const [saved, setSaved] = useState<Working>(() => resolveWorking(base, overrides));
  const [slug, setSlug] = useState(heroes[0]?.slug ?? "");
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const bySlug = useMemo(() => new Map(heroes.map((h) => [h.slug, h])), [heroes]);

  // 要送給伺服器的內容 = 與「自動推導」不同的英雄（亦即整份覆寫）。
  const payload = useMemo(() => diffMap(working, base), [working, base]);
  // 尚未儲存的變更 = 與「上次儲存」不同的英雄。
  const pending = useMemo(() => diffMap(working, saved), [working, saved]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? heroes.filter((h) => h.name.toLowerCase().includes(needle)) : heroes;
  }, [heroes, q]);

  const pendingCount = Object.keys(pending).length;

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/counters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `HTTP ${res.status}`);
      }
      const body = (await res.json()) as { saved: number };
      setSaved(working);
      setStatus({ kind: "ok", text: `已儲存 ${body.saved} 位英雄的覆寫，前台已更新。` });
      router.refresh();
    } catch (e) {
      setStatus({ kind: "error", text: "儲存失敗：" + (e instanceof Error ? e.message : String(e)) });
    } finally {
      setSaving(false);
    }
  }

  const cur = working[slug];

  return (
    <div className="space-y-4">
      <div className="ui-card flex flex-wrap items-center gap-3 p-3 text-xs text-slate-400">
        <span>
          未儲存變更 <span className="text-gold-400">{pendingCount}</span> 位
        </span>
        <button
          type="button"
          onClick={save}
          disabled={saving || pendingCount === 0}
          className="rounded-md border border-gold-500/60 bg-gold-500/10 px-3 py-1.5 text-gold-400 transition-colors hover:bg-gold-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "儲存中…" : "儲存變更"}
        </button>
        <button
          type="button"
          onClick={() => {
            setWorking(saved);
            setStatus(null);
          }}
          disabled={saving || pendingCount === 0}
          className="rounded-md border border-ink-700/70 px-3 py-1.5 text-slate-300 transition-colors hover:bg-ink-850 disabled:cursor-not-allowed disabled:opacity-40"
        >
          還原未儲存變更
        </button>
        {status && (
          <span className={status.kind === "ok" ? "text-jade-400" : "text-rose-400"}>
            {status.text}
          </span>
        )}
        <span className="ml-auto text-slate-500">
          目前共有 {Object.keys(payload).length} 位英雄使用自訂覆寫
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋英雄名稱"
            className="h-9 w-full rounded-md border border-ink-700/70 bg-ink-900 px-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-gold-500/50"
          />
          <div className="ui-card max-h-[560px] overflow-y-auto p-1">
            {list.map((h) => (
              <button
                key={h.slug}
                type="button"
                onClick={() => setSlug(h.slug)}
                className={
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors " +
                  (slug === h.slug ? "bg-ink-800" : "hover:bg-ink-850")
                }
              >
                <img
                  src={h.icon}
                  alt={h.name}
                  width={28}
                  height={28}
                  loading="lazy"
                  className="h-7 w-7 shrink-0 rounded bg-ink-800 object-cover"
                />
                <span
                  className={
                    "flex-1 truncate text-sm " +
                    (slug === h.slug ? "text-gold-400" : "text-slate-300")
                  }
                >
                  {h.name}
                </span>
                {pending[h.slug] && <span className="text-[10px] text-gold-400">●</span>}
              </button>
            ))}
            {!list.length && (
              <p className="px-2 py-6 text-center text-xs text-slate-500">找不到英雄。</p>
            )}
          </div>
        </aside>

        <section className="ui-card space-y-5 p-4">
          {cur ? (
            <>
              <div className="flex items-center gap-3">
                <img
                  src={bySlug.get(slug)?.icon}
                  alt={bySlug.get(slug)?.name}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-lg border border-ink-700 bg-ink-800 object-cover"
                />
                <div>
                  <span className="font-display text-xl text-slate-100">
                    {bySlug.get(slug)?.name}
                  </span>
                  <p className="text-xs text-slate-500">編輯此英雄的克制關係，雙向會自動同步。</p>
                </div>
              </div>

              <EditableList
                title="克制我的"
                hint="這些英雄克制當前英雄（左側）。"
                slugs={cur.counteredBy}
                bySlug={bySlug}
                heroes={heroes}
                onAdd={(s) => setWorking((ws) => link(ws, s, slug))}
                onRemove={(s) => setWorking((ws) => unlink(ws, s, slug))}
              />
              <EditableList
                title="我克制的"
                hint="當前英雄克制這些英雄（右側）。"
                slugs={cur.counters}
                bySlug={bySlug}
                heroes={heroes}
                onAdd={(s) => setWorking((ws) => link(ws, slug, s))}
                onRemove={(s) => setWorking((ws) => unlink(ws, slug, s))}
              />
            </>
          ) : (
            <p className="text-sm text-slate-500">請選擇一位英雄。</p>
          )}
        </section>
      </div>
    </div>
  );
}

function EditableList({
  title,
  hint,
  slugs,
  bySlug,
  heroes,
  onAdd,
  onRemove,
}: {
  title: string;
  hint: string;
  slugs: string[];
  bySlug: Map<string, CounterRef>;
  heroes: CounterRef[];
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
}) {
  const [term, setTerm] = useState("");
  const present = new Set(slugs);
  const matches = term.trim()
    ? heroes
        .filter((h) => h.name.toLowerCase().includes(term.trim().toLowerCase()) && !present.has(h.slug))
        .slice(0, 8)
    : [];

  return (
    <div className="space-y-2 border-t border-ink-800/70 pt-4">
      <h3 className="text-sm font-medium text-slate-200">
        {title} <span className="text-xs text-slate-500">（{slugs.length}）</span>
      </h3>
      <p className="text-xs text-slate-500">{hint}</p>
      <div className="flex flex-wrap gap-2">
        {slugs.map((s) => {
          const h = bySlug.get(s);
          if (!h) return null;
          return (
            <span key={s} className="ui-card flex items-center gap-2 px-2 py-1">
              <img
                src={h.icon}
                alt={h.name}
                width={24}
                height={24}
                loading="lazy"
                className="h-6 w-6 rounded bg-ink-800 object-cover"
              />
              <span className="text-sm text-slate-200">{h.name}</span>
              <button
                type="button"
                onClick={() => onRemove(s)}
                title="移除"
                className="text-slate-500 transition-colors hover:text-rose-400"
              >
                ✕
              </button>
            </span>
          );
        })}
        {!slugs.length && <span className="text-xs text-slate-600">尚無資料</span>}
      </div>
      <input
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="搜尋並新增英雄"
        className="h-9 w-full rounded-md border border-ink-700/70 bg-ink-900 px-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-gold-500/50"
      />
      {matches.length ? (
        <div className="flex flex-wrap gap-2">
          {matches.map((h) => (
            <button
              key={h.slug}
              type="button"
              onClick={() => {
                onAdd(h.slug);
                setTerm("");
              }}
              className="ui-card flex items-center gap-2 px-2 py-1 transition-colors hover:border-gold-500/50"
            >
              <img
                src={h.icon}
                alt={h.name}
                width={24}
                height={24}
                loading="lazy"
                className="h-6 w-6 rounded bg-ink-800 object-cover"
              />
              <span className="text-sm text-slate-300">{h.name}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
