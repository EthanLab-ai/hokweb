"use client";

import { useEffect, useState } from "react";
import type { Skill } from "@/lib/data";

export default function SkillList({ skills }: { skills: Skill[] }) {
  const [active, setActive] = useState<Skill | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <>
      <div className="space-y-3">
        {skills.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s)}
            className="ui-card flex w-full gap-3 p-3 text-left transition-colors hover:border-gold-500/40"
          >
            <img
              src={s.icon}
              alt={s.name}
              width={48}
              height={48}
              loading="lazy"
              className="h-12 w-12 shrink-0 rounded-md border border-ink-700/60 bg-ink-850 object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-100">{s.name}</span>
                {s.passive && <span className="ui-chip">被動</span>}
                {s.ult && <span className="ui-chip">大招</span>}
                {!s.passive && s.cd != null && s.cd > 0 && (
                  <span className="text-xs text-slate-500">冷卻 {s.cd}s</span>
                )}
                {s.cost != null && s.cost > 0 && (
                  <span className="text-xs text-slate-500">消耗 {s.cost}</span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {active ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4"
          onClick={() => setActive(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={active.name}
            className="ui-card max-h-[90vh] w-full max-w-lg overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 border-b border-ink-800/70 p-4">
              <img
                src={active.icon}
                alt={active.name}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-md border border-ink-700/60 bg-ink-850 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg text-slate-100">{active.name}</h3>
                  {active.passive && <span className="ui-chip">被動</span>}
                  {active.ult && <span className="ui-chip">大招</span>}
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                  {!active.passive && active.cd != null && active.cd > 0 && (
                    <span>冷卻 {active.cd}s</span>
                  )}
                  {active.cost != null && active.cost > 0 && <span>消耗 {active.cost}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="關閉"
                className="shrink-0 rounded-md border border-ink-700/70 px-2 py-1 text-sm text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 p-4">
              {active.video ? (
                <video
                  key={active.video}
                  src={active.video}
                  controls
                  playsInline
                  preload="metadata"
                  poster={active.icon}
                  className="aspect-video w-full rounded-md border border-ink-700/60 bg-black"
                />
              ) : null}

              <p className="text-sm leading-relaxed text-slate-300">{active.desc}</p>

              {active.tags.length ? (
                <div className="flex flex-wrap gap-1">
                  {active.tags.map((t) => (
                    <span key={t} className="ui-chip">
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
