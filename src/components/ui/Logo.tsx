import clsx from "clsx";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={clsx("grid size-8 shrink-0 place-items-center rounded-[9px] bg-gradient-to-br from-[#22d3ee] to-[#6366f1]", className)} aria-hidden>
      <svg viewBox="0 0 32 32" className="size-full">
        <path d="M7 13.5c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 4.3-2 5 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M7 20c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 4.3-2 5 0" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-none">
        <span className={clsx("block text-[17px] font-semibold tracking-tight", dark ? "text-white" : "text-slate-900")}>Aquarius</span>
        <span className={clsx("hidden text-[10px] font-medium uppercase tracking-[0.18em] sm:block", dark ? "text-aqua-300/80" : "text-aqua-700")}>Journal Production</span>
      </span>
    </span>
  );
}
