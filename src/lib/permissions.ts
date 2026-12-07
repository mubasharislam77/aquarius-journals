import { MEMBER_ROLES, type ArticleStatus, type MemberRole } from "@/lib/types";

export { MEMBER_ROLES, type MemberRole };

export const ROLE_HINTS: Record<MemberRole, string> = {
  owner: "Everything, including settings, team and deleting the journal",
  editor: "All production work: import, edit, assign, move, export and publish",
  copyeditor: "Manuscript, references, declarations, checks and preview",
  layout: "Preview, XML, exports and issues",
  viewer: "Can read everything but change nothing",
};

const MATRIX = {
  "journal.view": ["owner", "editor", "copyeditor", "layout", "viewer"],
  "journal.settings": ["owner"],
  "journal.delete": ["owner"],
  "journal.backup": ["owner", "editor"],
  "journal.restore": ["owner", "editor"],
  "team.view": ["owner", "editor", "copyeditor", "layout", "viewer"],
  "team.manage": ["owner"],
  "article.view": ["owner", "editor", "copyeditor", "layout", "viewer"],
  "article.create": ["owner", "editor"],
  "article.delete": ["owner", "editor"],
  "article.import": ["owner", "editor"],
  "article.edit": ["owner", "editor", "copyeditor"],
  "article.details": ["owner", "editor"],
  "article.check": ["owner", "editor", "copyeditor", "layout"],
  "article.xml": ["owner", "editor", "layout"],
  "article.export": ["owner", "editor", "layout"],
  "article.assign": ["owner", "editor"],
  "article.move": ["owner", "editor", "copyeditor", "layout"],
  "article.publish": ["owner", "editor", "layout"],
  "issue.manage": ["owner", "editor", "layout"],
  "comment.write": ["owner", "editor", "copyeditor", "layout"],
} as const satisfies Record<string, readonly MemberRole[]>;

export type Permission = keyof typeof MATRIX;
export const PERMISSIONS = Object.keys(MATRIX) as Permission[];

export function isMemberRole(value: unknown): value is MemberRole {
  return typeof value === "string" && value in MEMBER_ROLES;
}

export function can(role: MemberRole | null | undefined, action: Permission) {
  return !!role && (MATRIX[action] as readonly MemberRole[]).includes(role);
}

export function rolesFor(action: Permission): MemberRole[] {
  return [...MATRIX[action]];
}

export type PermissionMap = Record<Permission, boolean>;

export function permissionsFor(role: MemberRole | null | undefined): PermissionMap {
  return Object.fromEntries(PERMISSIONS.map((p) => [p, can(role, p)])) as PermissionMap;
}

const STAGES: Record<MemberRole, readonly ArticleStatus[]> = {
  owner: ["draft", "production", "copyediting", "layout", "ready", "published"],
  editor: ["draft", "production", "copyediting", "layout", "ready", "published"],
  copyeditor: ["production", "copyediting", "layout"],
  layout: ["layout", "ready", "published"],
  viewer: [],
};

export function canMove(role: MemberRole | null | undefined, from: ArticleStatus, to: ArticleStatus) {
  if (!role || !can(role, "article.move") || from === to) return false;
  if ((from === "published" || to === "published") && !can(role, "article.publish")) return false;
  return STAGES[role].includes(from) && STAGES[role].includes(to);
}
