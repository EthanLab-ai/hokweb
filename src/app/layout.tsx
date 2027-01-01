import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "HOK Insight · 王者榮耀國際服資料庫",
    template: "%s · HOK Insight",
  },
  description:
    "王者榮耀國際服（Honor of Kings）英雄、銘文、裝備與每日勝率統計資料庫，資料同步自官方營地與社群統計。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-screen font-sans">
        <SiteHeader />
        <main className="mx-auto max-w-content px-4 py-8">{children}</main>
        <footer className="border-t border-ink-800/80 py-8">
          <div className="mx-auto max-w-content px-4 text-xs leading-relaxed text-slate-500">
            <p>
              資料來源：王者營地（Camp HOK）與 HoKStats.gg。本站為非官方資料聚合工具，數據僅供參考。
            </p>
            <p className="mt-1">Honor of Kings 相關商標、圖像與素材版權歸其各自所有者所有。</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
