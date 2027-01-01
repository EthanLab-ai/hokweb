"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "首頁" },
  { href: "/heroes/", label: "英雄" },
  { href: "/counters/", label: "克制鏈" },
  { href: "/items/", label: "裝備" },
  { href: "/arcana/", label: "銘文" },
  { href: "/trends/", label: "每日趨勢" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-ink-800/80 bg-ink-950/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-content items-center gap-6 px-4">
        <Link href="/" className="font-display text-lg tracking-wide text-gold-400">
          HOK <span className="text-slate-200">Insight</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.replace(/\/$/, ""));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  "rounded-md px-3 py-1.5 transition-colors " +
                  (active
                    ? "bg-ink-800 text-gold-400"
                    : "text-slate-400 hover:bg-ink-850 hover:text-slate-200")
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/admin/"
          className="ml-auto text-xs text-slate-500 transition-colors hover:text-slate-300"
        >
          後台
        </Link>
      </div>
    </header>
  );
}
