import type { NextRequest } from "next/server";
import { User } from "@/lib/models";
import { OjsPublication } from "@/lib/models/publication";
import { slugify } from "@/lib/export/build";
import { loadScope } from "@/lib/export/ojs-scope";
import { readIntegration, toIntegrationView } from "@/lib/export/ojs-settings";
import { batchIdFor, crossrefPlan, ojsPlan } from "@/lib/export/ojs-prepare";
import type { OjsVersionName } from "@/lib/export/ojs-types";
import { AccessError } from "@/app/actions/access";

const VERSIONS = ["3.3", "3.4", "3.5"];

function xml(body: string, name: string) {
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/integrations/[kind]/[scope]/[id]">) {
  const { kind, scope, id } = await ctx.params;
  const params = request.nextUrl.searchParams;
  try {
    if ((kind !== "crossref" && kind !== "ojs") || (scope !== "article" && scope !== "issue")) return new Response("Not found", { status: 404 });
    const data = await loadScope(scope, id, "article.export", kind === "ojs");
    const view = toIntegrationView(await readIntegration(data.journalId));
    const name = scope === "article" ? slugify(data.label) : slugify(`${data.journal.abbreviation || data.journal.name} ${data.label}`);
    if (kind === "crossref") {
      const user = await User.findById(data.userId).select("email").lean();
      const url = params.get("url")?.slice(0, 500) ?? "";
      const plan = crossrefPlan(data, view, user?.email ?? "", scope === "article" && url ? { [data.id]: url } : {});
      const errors = plan.problems.filter((p) => p.severity === "error");
      if (errors.length) return new Response(`The Crossref deposit can’t be built yet:\n${errors.map((p) => `- ${p.where ? `${p.where}: ` : ""}${p.message}`).join("\n")}\n`, { status: 422, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      return xml(plan.build(batchIdFor(data)), `${name}-crossref.xml`);
    }
    const requested = params.get("version") ?? "";
    const version = (VERSIONS.includes(requested) ? requested : view.ojs.version) as OjsVersionName;
    const plan = ojsPlan(data, view, version);
    const body = await plan.build();
    await OjsPublication.create({
      journalId: data.journalId,
      scope,
      targetId: data.id,
      userId: data.userId,
      method: "package",
      ojsVersion: version,
      status: "packaged",
      message: `Native XML package for OJS ${version} downloaded (${data.bundles.length} article${data.bundles.length === 1 ? "" : "s"}, ${body.length > 1024 * 1024 ? `${(body.length / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(body.length / 1024))} KB`}).`,
    });
    return xml(body, `${name}-ojs-${version}-native.xml`);
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
