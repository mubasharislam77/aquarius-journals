import type { NextRequest } from "next/server";
import { isValidIssn } from "@/lib/validators";
import { AccessError, requireUserId } from "@/app/actions/access";

const UA = "Aquarius-Journal-Production/1.0";

async function getJson(url: string) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(6000), cache: "no-store" });
    return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

type Found = { title: string; publisher: string; issnPrint: string; issnOnline: string; homepage: string; license: string; subjects: string[]; inDoaj: boolean; sources: string[] };

export async function GET(request: NextRequest) {
  try {
    await requireUserId();
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: "Sign in again." }, { status: 401 });
    throw error;
  }
  const issn = (request.nextUrl.searchParams.get("issn") ?? "").trim().toUpperCase();
  if (!/^\d{4}-\d{3}[\dX]$/.test(issn) || !isValidIssn(issn)) return Response.json({ ok: false, error: "Enter a valid ISSN first (1234-567X)." }, { status: 400 });

  const [crossref, openalex, doaj] = await Promise.all([
    getJson(`https://api.crossref.org/journals/${issn}`),
    getJson(`https://api.openalex.org/sources/issn:${issn}`),
    getJson(`https://doaj.org/api/search/journals/issn%3A${issn}`),
  ]);
  const found: Found = { title: "", publisher: "", issnPrint: "", issnOnline: "", homepage: "", license: "", subjects: [], inDoaj: false, sources: [] };

  const cr = (crossref?.message ?? null) as { title?: string; publisher?: string; "issn-type"?: { value: string; type: string }[]; subjects?: { name: string }[] } | null;
  if (cr) {
    found.sources.push("Crossref");
    found.title ||= cr.title ?? "";
    found.publisher ||= cr.publisher ?? "";
    for (const t of cr["issn-type"] ?? []) {
      if (t.type === "print") found.issnPrint ||= t.value;
      if (t.type === "electronic") found.issnOnline ||= t.value;
    }
    found.subjects.push(...(cr.subjects ?? []).map((s) => s.name));
  }
  const oa = openalex as { display_name?: string; host_organization_name?: string; homepage_url?: string; issn?: string[]; issn_l?: string } | null;
  if (oa?.display_name) {
    found.sources.push("OpenAlex");
    found.title ||= oa.display_name;
    found.publisher ||= oa.host_organization_name ?? "";
    found.homepage ||= oa.homepage_url ?? "";
  }
  const dj = (doaj?.results as { bibjson?: { title?: string; publisher?: { name?: string }; pissn?: string; eissn?: string; ref?: { journal?: string }; license?: { type?: string; url?: string }[]; subject?: { term: string }[] } }[] | undefined)?.[0]?.bibjson;
  if (dj) {
    found.sources.push("DOAJ");
    found.inDoaj = true;
    found.title ||= dj.title ?? "";
    found.publisher ||= dj.publisher?.name ?? "";
    found.issnPrint ||= dj.pissn ?? "";
    found.issnOnline ||= dj.eissn ?? "";
    found.homepage ||= dj.ref?.journal ?? "";
    found.license = dj.license?.[0]?.url ?? "";
    found.subjects.push(...(dj.subject ?? []).map((s) => s.term));
  }
  if (!found.sources.length) return Response.json({ ok: false, error: "No registry knows this ISSN yet. Fill the details in by hand." }, { status: 404 });
  found.subjects = [...new Set(found.subjects)].slice(0, 6);
  return Response.json({ ok: true, journal: found });
}
