import "server-only";
import { User } from "@/lib/models";
import { Deposit } from "@/lib/models/deposit";
import { OjsPublication } from "@/lib/models/publication";
import type { DepositView, PublicationView, PublishHistory, PublishScope } from "@/lib/export/ojs-types";

type Row = Record<string, unknown> & { _id: { toString(): string }; userId?: unknown; createdAt?: Date };

const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : typeof d === "string" ? d : null);

export function toDepositView(d: Row, names: Map<string, string>): DepositView {
  const counts = (d.counts ?? {}) as Partial<DepositView["counts"]>;
  return {
    id: d._id.toString(),
    batchId: String(d.batchId ?? ""),
    test: d.test !== false,
    status: (d.status as DepositView["status"]) ?? "submitted",
    dois: (d.dois as string[]) ?? [],
    message: String(d.message ?? ""),
    counts: { records: counts.records ?? 0, success: counts.success ?? 0, warning: counts.warning ?? 0, failure: counts.failure ?? 0 },
    diagnostics: ((d.diagnostics as DepositView["diagnostics"]) ?? []).map((x) => ({ doi: x.doi ?? "", status: x.status ?? "", message: x.message ?? "" })),
    createdAt: iso(d.createdAt) ?? new Date().toISOString(),
    checkedAt: iso(d.checkedAt),
    userName: names.get(String(d.userId)) ?? "",
  };
}

export function toPublicationView(p: Row, names: Map<string, string>): PublicationView {
  return {
    id: p._id.toString(),
    method: p.method === "api" ? "api" : "package",
    ojsVersion: String(p.ojsVersion ?? ""),
    status: (p.status as PublicationView["status"]) ?? "packaged",
    submissionId: typeof p.submissionId === "number" ? p.submissionId : null,
    url: String(p.url ?? ""),
    message: String(p.message ?? ""),
    steps: ((p.steps as PublicationView["steps"]) ?? []).map((s) => ({ label: s.label ?? "", ok: Boolean(s.ok), detail: s.detail ?? "" })),
    createdAt: iso(p.createdAt) ?? new Date().toISOString(),
    userName: names.get(String(p.userId)) ?? "",
  };
}

export async function userNames(ids: unknown[]) {
  const unique = [...new Set(ids.map(String))];
  const users = await User.find({ _id: { $in: unique } }).select("name").lean();
  return new Map(users.map((u) => [u._id.toString(), u.name]));
}

export async function loadHistory(scope: PublishScope, targetId: string): Promise<PublishHistory> {
  const [deposits, publications] = await Promise.all([
    Deposit.find({ scope, targetId }).select("-log").sort({ createdAt: -1 }).limit(25).lean(),
    OjsPublication.find({ scope, targetId }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);
  const names = await userNames([...deposits, ...publications].map((r) => r.userId));
  return {
    deposits: deposits.map((d) => toDepositView(d as unknown as Row, names)),
    publications: publications.map((p) => toPublicationView(p as unknown as Row, names)),
  };
}
