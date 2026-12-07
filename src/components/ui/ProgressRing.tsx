export function ProgressRing({ value, size = 40, stroke = 4, label = true, tone }: { value: number; size?: number; stroke?: number; label?: boolean; tone?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = tone ?? (value >= 100 ? "#059669" : value >= 60 ? "#0891b2" : value >= 30 ? "#d97706" : "#94a3b8");
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${value}% complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      {label && <span className="absolute text-[10px] font-semibold tabular-nums" style={{ fontSize: Math.max(9, size * 0.24) }}>{value}%</span>}
    </span>
  );
}

export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  const color = value >= 100 ? "bg-emerald-500" : value >= 60 ? "bg-aqua-500" : value >= 30 ? "bg-amber-500" : "bg-slate-300";
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <span className={`aq-bar block h-full rounded-full ${color}`} style={{ width: `${Math.max(value, 3)}%` }} />
    </span>
  );
}
