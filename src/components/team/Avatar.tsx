import clsx from "clsx";
import { MEMBER_ROLES, type MemberRole } from "@/lib/types";
import { Badge, type Tone } from "@/components/ui/primitives";

const GRADIENTS = [
  "from-aqua-400 to-sky-600",
  "from-violet-400 to-indigo-600",
  "from-emerald-400 to-teal-600",
  "from-amber-400 to-orange-600",
  "from-rose-400 to-pink-600",
  "from-sky-400 to-blue-600",
  "from-fuchsia-400 to-violet-600",
];

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function hash(value: string) {
  let h = 0;
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

const SIZES = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-12 text-base" };

export function Avatar({ id, name, size = "sm", className, title }: { id: string; name: string; size?: keyof typeof SIZES; className?: string; title?: string }) {
  return (
    <span
      title={title ?? name}
      className={clsx("inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white select-none", GRADIENTS[hash(id) % GRADIENTS.length], SIZES[size], className)}
    >
      {initials(name)}
    </span>
  );
}

export const ROLE_TONES: Record<MemberRole, Tone> = {
  owner: "violet",
  editor: "aqua",
  copyeditor: "amber",
  layout: "blue",
  viewer: "slate",
};

export function RoleChip({ role, className }: { role: MemberRole; className?: string }) {
  return (
    <Badge tone={ROLE_TONES[role]} className={clsx("whitespace-nowrap", className)}>
      {MEMBER_ROLES[role]}
    </Badge>
  );
}
