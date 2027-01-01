const TIER_STYLES: Record<string, string> = {
  "S+": "bg-gold-400 text-ink-950",
  S: "bg-gold-500 text-ink-950",
  A: "bg-jade-500 text-ink-950",
  B: "bg-ink-700 text-slate-200",
  C: "bg-ink-800 text-slate-400",
};

export default function TierBadge({ tier, className = "" }: { tier: string | null; className?: string }) {
  if (!tier) return null;
  const style = TIER_STYLES[tier] ?? "bg-ink-700 text-slate-200";
  return (
    <span
      className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-semibold ${style} ${className}`}
      title={`Tier ${tier}`}
    >
      {tier}
    </span>
  );
}
