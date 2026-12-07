import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { OjsVersionName } from "@/lib/export/ojs-types";

export type OjsTarget = { baseUrl: string; journalPath: string; token: string; version: OjsVersionName };
export type OjsReply<T = unknown> = { ok: boolean; status: number; data: T | null; error: string };

const TIMEOUT = 45_000;

export function ojsApiRoot(t: Pick<OjsTarget, "baseUrl" | "journalPath">) {
  return `${t.baseUrl.replace(/\/+$/, "")}/index.php/${encodeURIComponent(t.journalPath)}/api/v1`;
}

export function safeBaseUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function privateAddress(ip: string) {
  if (isIP(ip) === 6) return /^(::1?$|f[cd]|fe[89ab]|::ffff:(127|10|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\.)/i.test(ip);
  return /^(127|10|0|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(ip) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip);
}

export async function publicHost(url: URL) {
  if (process.env.NODE_ENV !== "production") return true;
  try {
    const found = await lookup(url.hostname, { all: true });
    return found.length > 0 && !found.some((a) => privateAddress(a.address));
  } catch {
    return false;
  }
}

function describe(status: number, data: unknown) {
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.errorMessage === "string") return d.errorMessage;
    const fields = Object.entries(d)
      .filter(([, v]) => Array.isArray(v) || (v && typeof v === "object"))
      .map(([k, v]) => `${k}: ${JSON.stringify(v).replace(/[[\]{}"]/g, " ").replace(/\s+/g, " ").trim()}`)
      .slice(0, 4);
    if (fields.length) return fields.join(" · ");
  }
  if (status === 401) return "OJS rejected the API token (401). Check the token and that api_secret_key is set in OJS’s config.inc.php.";
  if (status === 403) return "The token’s user isn’t allowed to do this (403). Use a Journal Manager or Editor account.";
  if (status === 404) return "OJS answered 404. Check the base URL and the journal path.";
  return `OJS answered with HTTP ${status}.`;
}

async function call<T>(t: OjsTarget, method: string, path: string, body?: unknown, query = false): Promise<OjsReply<T>> {
  const url = new URL(`${ojsApiRoot(t)}${path}`);
  if (!(await publicHost(url))) return { ok: false, status: 0, data: null, error: "That OJS address points to a private network, which isn’t allowed." };
  if (query) url.searchParams.set("apiToken", t.token);
  const headers: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${t.token}` };
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, { method, headers, body: payload, redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
    if (res.status >= 300 && res.status < 400) return { ok: false, status: res.status, data: null, error: "OJS redirected the request (often to a login page or https). Check the base URL." };
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      return { ok: false, status: res.status, data: null, error: res.ok ? "OJS didn’t return JSON. Is this the OJS address?" : describe(res.status, null) };
    }
    return res.ok ? { ok: true, status: res.status, data: data as T, error: "" } : { ok: false, status: res.status, data: null, error: describe(res.status, data) };
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return { ok: false, status: 0, data: null, error: timeout ? "OJS didn’t answer within 45 seconds." : "Couldn’t reach the OJS server. Check the base URL." };
  }
}

export async function ojsRequest<T>(t: OjsTarget, method: string, path: string, body?: unknown): Promise<OjsReply<T>> {
  const first = await call<T>(t, method, path, body);
  if (t.version === "3.3" && first.status === 401) return call<T>(t, method, path, body, true);
  return first;
}

type Named = Record<string, string> | string | undefined;
const pick = (v: Named) => (typeof v === "string" ? v : v ? (Object.values(v).find(Boolean) ?? "") : "");

export type OjsProbe = { ok: boolean; message: string; submissions: number | null; sections: { id: number; title: string; abbrev: string }[]; authorGroupId: number | null };

export async function probeOjs(t: OjsTarget): Promise<OjsProbe> {
  const subs = await ojsRequest<{ itemsMax?: number }>(t, "GET", "/submissions?count=1");
  if (!subs.ok) return { ok: false, message: subs.error, submissions: null, sections: [], authorGroupId: null };
  let sections: OjsProbe["sections"] = [];
  if (t.version === "3.5") {
    const res = await ojsRequest<{ items?: { id: number; title?: Named; abbrev?: Named }[] }>(t, "GET", "/sections?count=50");
    sections = (res.data?.items ?? []).map((s) => ({ id: s.id, title: pick(s.title), abbrev: pick(s.abbrev) }));
  }
  const users = await ojsRequest<{ items?: { groups?: { id: number; roleId: number }[] }[] }>(t, "GET", "/users?roleIds=65&count=1");
  const authorGroupId = users.data?.items?.[0]?.groups?.find((g) => g.roleId === 65)?.id ?? null;
  const total = typeof subs.data?.itemsMax === "number" ? subs.data.itemsMax : null;
  return {
    ok: true,
    message: `Connected to OJS ${t.version}. The token works${total === null ? "" : ` and can see ${total} submission${total === 1 ? "" : "s"}`}.`,
    submissions: total,
    sections,
    authorGroupId,
  };
}
