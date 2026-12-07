import "server-only";
import type { ExportBundle } from "@/lib/export/load";
import { ojsRequest, type OjsTarget } from "@/lib/export/ojs-api";
import { abstractParagraphs, articleUrlPath, citationText, DOI_PATTERN, normalizeDoi, normalizeOrcid, plainText } from "@/lib/export/ojs-common";
import type { NativeFile } from "@/lib/export/ojs-native";

export type SendSettings = { locale: string; sectionId: number | null; authorGroupId: number | null; genreId: number | null };
export type SendStep = { label: string; ok: boolean; detail: string };
export type SendResult = { status: "sent" | "partial" | "failed"; submissionId: number | null; publicationId: number | null; url: string; message: string; steps: SendStep[] };

type Submission = { id: number; currentPublicationId?: number; publications?: { id: number }[]; urlWorkflow?: string };

const SUBMISSION_FILE_STAGE = 2;

export const API_LIMITS = [
  "OJS’s REST API has no endpoint for creating galleys, so galleys are attached in OJS (Production › Galleys) or by importing the Native XML package.",
  "The API can’t create issues; schedule the submission into an issue in OJS.",
  "OJS 3.3’s API can’t add contributors, so for 3.3 use the Native XML package.",
];

export function sendBlockers(target: OjsTarget, s: SendSettings) {
  const out: string[] = [];
  if (target.version === "3.3") out.push("OJS 3.3’s REST API can’t add authors or attach files to a publication. Use the Native XML package instead.");
  if (!target.token) out.push("Save an OJS API token in Integrations.");
  if (!s.sectionId) out.push("Set the OJS section ID in Integrations (Settings › Journal › Sections shows it).");
  if (!s.authorGroupId) out.push("Set the OJS Author role ID in Integrations (Test connection can find it).");
  if (!s.genreId) out.push("Set the OJS file component ID for “Article Text” in Integrations (usually 1).");
  return out;
}

function publicationPatch(b: ExportBundle, L: string) {
  const a = b.article;
  const abstract = abstractParagraphs(a.abstract).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("");
  const pages = a.fpage ? `${a.fpage}${a.lpage ? `-${a.lpage}` : ""}` : a.elocationId;
  const patch: Record<string, unknown> = { title: { [L]: plainText(a.title) || "Untitled" }, urlPath: articleUrlPath(a) };
  if (a.subtitle) patch.subtitle = { [L]: plainText(a.subtitle) };
  if (abstract) patch.abstract = { [L]: abstract };
  if (a.keywords.length) patch.keywords = { [L]: a.keywords };
  if (pages) patch.pages = pages;
  const license = a.license || b.journal.license;
  if (license) patch.licenseUrl = license;
  const refs = a.references.map(citationText).filter(Boolean);
  if (refs.length) patch.citationsRaw = refs.join("\n");
  return patch;
}

function contributor(a: ExportBundle["article"]["authors"][number], L: string, s: SendSettings, version: string) {
  const given = a.given.trim() || a.surname.trim();
  const body: Record<string, unknown> = { givenName: { [L]: given }, familyName: { [L]: a.given.trim() ? a.surname.trim() : "" }, email: a.email.trim(), userGroupId: s.authorGroupId, includeInBrowse: true };
  const orcid = normalizeOrcid(a.orcid);
  if (orcid) body.orcid = `https://orcid.org/${orcid}`;
  if (a.affiliation.trim()) {
    if (version === "3.5") body.affiliations = [{ name: { [L]: a.affiliation.trim() } }];
    else body.affiliation = { [L]: a.affiliation.trim() };
  }
  return body;
}

export async function sendToOjs(target: OjsTarget, s: SendSettings, b: ExportBundle, files: NativeFile[], contextId?: number): Promise<SendResult> {
  const steps: SendStep[] = [];
  const step = (label: string, ok: boolean, detail = "") => steps.push({ label, ok, detail });
  const L = s.locale;
  const created = await ojsRequest<Submission>(target, "POST", "/submissions", { sectionId: s.sectionId, locale: L });
  if (!created.ok || !created.data) {
    step("Create submission", false, created.error);
    return { status: "failed", submissionId: null, publicationId: null, url: "", message: created.error, steps };
  }
  const sub = created.data;
  const publicationId = sub.currentPublicationId ?? sub.publications?.[0]?.id ?? null;
  step("Create submission", true, `Submission #${sub.id}`);
  const base = `/submissions/${sub.id}`;
  if (publicationId) {
    const meta = await ojsRequest(target, "PUT", `${base}/publications/${publicationId}`, publicationPatch(b, L));
    step("Title, abstract, keywords, pages and references", meta.ok, meta.error);
    const doi = normalizeDoi(b.article.doi);
    if (DOI_PATTERN.test(doi) && contextId) {
      const made = await ojsRequest<{ id: number }>(target, "POST", "/dois", { doi, contextId });
      const linked = made.ok && made.data ? await ojsRequest(target, "PUT", `${base}/publications/${publicationId}`, { doiId: made.data.id }) : made;
      step("DOI", linked.ok, linked.ok ? doi : `${linked.error} Add the DOI in OJS.`);
    }
    for (const a of b.article.authors.filter((p) => p.given.trim() || p.surname.trim())) {
      const res = await ojsRequest(target, "POST", `${base}/publications/${publicationId}/contributors`, contributor(a, L, s, target.version));
      step(`Contributor: ${[a.given, a.surname].filter(Boolean).join(" ")}`, res.ok, res.error);
    }
  } else step("Publication metadata", false, "OJS didn’t return a publication ID.");
  for (const f of files) {
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(f.data)], { type: f.mime }), f.name);
    form.set("fileStage", String(SUBMISSION_FILE_STAGE));
    form.set("genreId", String(s.genreId));
    form.set(`name[${L}]`, f.name);
    const res = await ojsRequest(target, "POST", `${base}/files`, form);
    step(`Upload ${f.label} (${f.name})`, res.ok, res.error);
  }
  if (target.version === "3.5" && publicationId) {
    const xml = files.find((f) => f.label === "JATS XML");
    if (xml) {
      const form = new FormData();
      form.set("file", new Blob([new Uint8Array(xml.data)], { type: "application/xml" }), xml.name);
      const res = await ojsRequest(target, "POST", `${base}/publications/${publicationId}/jats`, form);
      step("Attach JATS XML to the publication", res.ok, res.error);
    }
  }
  const submitted = await ojsRequest(target, "PUT", `${base}/submit`, { confirmCopyright: true });
  step("Submit into the editorial workflow", submitted.ok, submitted.error);
  const failed = steps.filter((x) => !x.ok).length;
  const url = sub.urlWorkflow || `${target.baseUrl.replace(/\/+$/, "")}/index.php/${encodeURIComponent(target.journalPath)}/workflow/access/${sub.id}`;
  return {
    status: failed ? "partial" : "sent",
    submissionId: sub.id,
    publicationId,
    url,
    message: failed ? `Submission #${sub.id} was created, but ${failed} step${failed === 1 ? "" : "s"} failed. Finish them in OJS.` : `Submission #${sub.id} is in OJS. Next: create the galleys in Production and schedule it into an issue.`,
    steps,
  };
}

export async function ojsContextId(target: OjsTarget) {
  const res = await ojsRequest<{ items?: { id: number; urlPath: string }[] }>(target, "GET", `/contexts?count=100`);
  return res.data?.items?.find((c) => c.urlPath === target.journalPath)?.id;
}
