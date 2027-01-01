import { auth } from "@/auth";
import { getBaseCounterMap } from "@/lib/counters-derived";
import { replaceCounterOverrides } from "@/lib/db";
import type { CounterLists } from "@/lib/counters";

// 只有通過 Google 登入且在白名單中的管理員可以寫入。
export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return Response.json({ error: "未授權" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const valid = new Set(Object.keys(getBaseCounterMap()));
  const clean: Record<string, CounterLists> = {};

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    for (const [slug, value] of Object.entries(payload as Record<string, unknown>)) {
      if (!valid.has(slug) || !value || typeof value !== "object") continue;
      const lists = value as Partial<CounterLists>;
      clean[slug] = {
        counters: sanitize(lists.counters, valid, slug),
        counteredBy: sanitize(lists.counteredBy, valid, slug),
      };
    }
  }

  replaceCounterOverrides(clean, email);
  return Response.json({ ok: true, saved: Object.keys(clean).length });
}

function sanitize(input: unknown, valid: Set<string>, self: string): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of input) {
    if (typeof s !== "string" || !valid.has(s) || s === self || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}
