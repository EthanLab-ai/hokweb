import type { Metadata } from "next";
import { auth, signIn, signOut } from "@/auth";
import { getHeroes } from "@/lib/data";
import { getBaseCounterMap } from "@/lib/counters-derived";
import { getCounterOverrides } from "@/lib/counters-store";
import type { CounterRef } from "@/lib/counters";
import CounterAdmin from "@/components/CounterAdmin";

export const metadata: Metadata = { title: "後台 · 克制鏈" };

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="ui-card mx-auto max-w-sm space-y-4 p-6">
        <h1 className="font-display text-lg text-slate-100">後台登入</h1>
        <p className="text-xs leading-relaxed text-slate-500">
          僅限授權的管理員。請使用已列入白名單的 Google 帳號登入，未授權的帳號無法進入。
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("google");
          }}
        >
          <button
            type="submit"
            className="h-9 w-full rounded-md border border-gold-500/60 bg-gold-500/10 text-sm text-gold-400 transition-colors hover:bg-gold-500/20"
          >
            使用 Google 登入
          </button>
        </form>
      </div>
    );
  }

  const heroes: CounterRef[] = getHeroes().map((h) => ({
    id: h.id,
    slug: h.slug,
    name: h.name,
    icon: h.icon,
    tier: h.tier,
  }));

  const base: Record<string, { counters: string[]; counteredBy: string[] }> = {};
  for (const [slug, rel] of Object.entries(getBaseCounterMap())) {
    base[slug] = {
      counters: rel.counters.map((c) => c.slug),
      counteredBy: rel.counteredBy.map((c) => c.slug),
    };
  }

  const overrides = getCounterOverrides();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl text-slate-100">後台 · 克制鏈</h1>
          <p className="text-sm text-slate-400">編輯英雄之間的克制關係，儲存後立即套用到公開頁面。</p>
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-400">
          <span className="hidden sm:inline">{session.user.email}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="rounded-md border border-ink-700/70 px-3 py-1.5 text-slate-300 transition-colors hover:bg-ink-850"
            >
              登出
            </button>
          </form>
        </div>
      </header>
      <CounterAdmin heroes={heroes} base={base} overrides={overrides} />
    </div>
  );
}
