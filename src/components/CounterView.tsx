import Link from "next/link";
import type { CounterRef } from "@/lib/counters";
import TierBadge from "./TierBadge";

type Select = (slug: string) => void;

function HeroNode({
  hero,
  onSelect,
  highlight,
}: {
  hero: CounterRef;
  onSelect?: Select;
  highlight?: boolean;
}) {
  const className =
    "ui-card group flex items-center gap-2 px-3 py-2 text-left transition-colors hover:border-gold-500/50" +
    (highlight ? " border-gold-500/60" : "");
  const body = (
    <>
      <img
        src={hero.icon}
        alt={hero.name}
        width={32}
        height={32}
        loading="lazy"
        className="h-8 w-8 shrink-0 rounded bg-ink-800 object-cover"
      />
      <span className="text-sm text-slate-200 group-hover:text-gold-400">{hero.name}</span>
      <TierBadge tier={hero.tier} />
    </>
  );
  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(hero.slug)} className={className}>
        {body}
      </button>
    );
  }
  return (
    <Link href={`/heroes/${hero.slug}/`} className={className}>
      {body}
    </Link>
  );
}

export function CounterChipGrid({
  heroes,
  empty = "暫無資料",
  onSelect,
}: {
  heroes: CounterRef[];
  empty?: string;
  onSelect?: Select;
}) {
  if (!heroes.length) return <p className="text-xs text-slate-500">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {heroes.map((h) => (
        <HeroNode key={h.slug} hero={h} onSelect={onSelect} />
      ))}
    </div>
  );
}

function ChainArrow() {
  return (
    <span className="flex flex-col items-center px-1 leading-none text-slate-600">
      <span className="text-[10px] text-slate-500">克制</span>
      <span className="text-sm">→</span>
    </span>
  );
}

function SideSlot({
  hero,
  label,
  onSelect,
}: {
  hero: CounterRef | null;
  label: string;
  onSelect?: Select;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      {hero ? (
        <HeroNode hero={hero} onSelect={onSelect} />
      ) : (
        <div className="ui-card px-3 py-2 text-xs text-slate-600">無資料</div>
      )}
      <span className="text-[10px] text-slate-500">{label}</span>
    </div>
  );
}

/**
 * Counter chain centred on the current hero: one hero on the left that counters
 * it, and one on the right that it counters.
 */
export function CounterFocus({
  self,
  left,
  right,
  onSelect,
}: {
  self: CounterRef;
  left: CounterRef | null;
  right: CounterRef | null;
  onSelect?: Select;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3">
      <SideSlot hero={left} label="克制我的" onSelect={onSelect} />
      <ChainArrow />
      <HeroNode hero={self} onSelect={onSelect} highlight />
      <ChainArrow />
      <SideSlot hero={right} label="我克制的" onSelect={onSelect} />
    </div>
  );
}
