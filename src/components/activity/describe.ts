import { ARTICLE_STATUSES, MEMBER_ROLES, type ActivityDTO, type ArticleStatus, type MemberRole } from "@/lib/types";

const stage = (s: string) => ARTICLE_STATUSES[s as ArticleStatus] ?? s;
const role = (r: string) => MEMBER_ROLES[r as MemberRole] ?? r;

export function describeActivity(a: ActivityDTO, withTitle = false) {
  const on = withTitle ? ` “${a.articleTitle}”` : "";
  switch (a.kind) {
    case "article.created":
      return `created${on || " the article"}`;
    case "status":
      return `moved${on || " it"} from ${stage(a.data.from)} to ${stage(a.data.to)}`;
    case "publish":
      return a.data.issue ? `published${on} in ${a.data.issue}` : `published${on || " the article"}`;
    case "assign":
      return a.data.to ? `assigned${on || " it"} to ${a.data.to}` : `removed the assignee${withTitle ? ` from${on}` : ""}`;
    case "due":
      return a.data.to ? `set the due date${withTitle ? ` of${on}` : ""} to ${new Date(a.data.to).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : `cleared the due date${withTitle ? ` of${on}` : ""}`;
    case "import":
      return `imported ${a.data.source || "a manuscript"}${withTitle ? ` into${on}` : ""}`;
    case "export":
      return `exported ${(a.data.format || "files").toUpperCase()}${withTitle ? ` for${on}` : ""}`;
    case "comment":
      return `commented${withTitle ? ` on${on}` : ""}`;
    case "invite.created":
      return `invited ${a.data.email} as ${role(a.data.role)}`;
    case "invite.accepted":
      return `joined as ${role(a.data.role)}`;
    case "member.role":
      return `changed a member’s role from ${role(a.data.from)} to ${role(a.data.to)}`;
    case "member.removed":
      return a.data.self === "true" ? "left the journal" : `removed ${a.data.name || "a member"} from the team`;
    default:
      return "made a change";
  }
}
