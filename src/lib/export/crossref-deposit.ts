import "server-only";
import { XMLParser } from "fast-xml-parser";

const HOST = { live: "https://doi.crossref.org", test: "https://test.crossref.org" };
const TIMEOUT = 30_000;

export type CrossrefLogin = { login: string; password: string; test: boolean };
export type DepositOutcome = { ok: boolean; httpStatus: number; message: string };
export type ResultOutcome = {
  status: "queued" | "completed" | "warning" | "failed" | "error";
  message: string;
  httpStatus: number;
  counts: { records: number; success: number; warning: number; failure: number };
  diagnostics: { doi: string; status: string; message: string }[];
  log: string;
};

const host = (test: boolean) => (test ? HOST.test : HOST.live);

export function textOf(body: string) {
  return body.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 600);
}

async function post(url: string, form: FormData) {
  try {
    const res = await fetch(url, { method: "POST", body: form, signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
    return { status: res.status, body: await res.text() };
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return { status: 0, body: timeout ? "Crossref didn’t answer within 30 seconds." : "Couldn’t reach Crossref. Check the server’s internet connection." };
  }
}

function authMessage(status: number, body: string) {
  if (status === 401 || status === 403 || /wrong credentials|incorrect username or password|authentication/i.test(body)) return "Crossref rejected the username or password.";
  if (status === 429) return "Crossref’s queue for this account is full (429). Wait for pending deposits to finish.";
  return "";
}

export async function submitDeposit(auth: CrossrefLogin, fileName: string, xml: string): Promise<DepositOutcome> {
  const form = new FormData();
  form.set("operation", "doMDUpload");
  form.set("login_id", auth.login);
  form.set("login_passwd", auth.password);
  form.set("fname", new Blob([xml], { type: "application/xml" }), fileName);
  const { status, body } = await post(`${host(auth.test)}/servlet/deposit`, form);
  if (!status) return { ok: false, httpStatus: 0, message: body };
  const denied = authMessage(status, body);
  if (denied) return { ok: false, httpStatus: status, message: denied };
  const text = textOf(body);
  if (status === 200 && /success/i.test(text) && !/failure/i.test(text)) return { ok: true, httpStatus: status, message: "Crossref received the deposit and queued it for processing." };
  return { ok: false, httpStatus: status, message: text || `Crossref answered with HTTP ${status}.` };
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", isArray: (name) => name === "record_diagnostic" });

type Diagnostic = { "@status"?: string; doi?: string | { "#text"?: string }; msg?: string | { "#text"?: string } };
const txt = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : v && typeof v === "object" && "#text" in v ? String((v as { "#text": unknown })["#text"]) : "");

export function parseResult(body: string, httpStatus: number): ResultOutcome {
  const empty = { records: 0, success: 0, warning: 0, failure: 0 };
  const log = body.slice(0, 20_000);
  if (!/<doi_batch_diagnostic/i.test(body)) {
    return { status: "queued", message: textOf(body) || "Crossref hasn’t published a result yet.", httpStatus, counts: empty, diagnostics: [], log };
  }
  const root = (parser.parse(body) as { doi_batch_diagnostic?: Record<string, unknown> }).doi_batch_diagnostic ?? {};
  const state = String(root["@status"] ?? "").toLowerCase();
  const data = (root.batch_data ?? {}) as Record<string, unknown>;
  const counts = { records: Number(data.record_count ?? 0) || 0, success: Number(data.success_count ?? 0) || 0, warning: Number(data.warning_count ?? 0) || 0, failure: Number(data.failure_count ?? 0) || 0 };
  const diagnostics = ((root.record_diagnostic ?? []) as Diagnostic[]).map((d) => ({ doi: txt(d.doi), status: String(d["@status"] ?? ""), message: txt(d.msg).slice(0, 500) }));
  if (state !== "completed") {
    return { status: "queued", message: state === "unknown_submission" ? "Crossref hasn’t picked up this batch yet." : `Crossref status: ${state || "pending"}.`, httpStatus, counts, diagnostics, log };
  }
  const status = counts.failure > 0 ? (counts.success > 0 ? "warning" : "failed") : counts.warning > 0 ? "warning" : "completed";
  const message =
    status === "completed"
      ? `Registered ${counts.success} DOI${counts.success === 1 ? "" : "s"}.`
      : status === "failed"
        ? diagnostics.find((d) => /fail/i.test(d.status))?.message || "Crossref rejected the deposit."
        : `${counts.success} succeeded, ${counts.warning} with warnings, ${counts.failure} failed.`;
  return { status, message, httpStatus, counts, diagnostics, log };
}

export async function fetchResult(auth: CrossrefLogin, batchId: string): Promise<ResultOutcome> {
  const form = new FormData();
  form.set("usr", auth.login);
  form.set("pwd", auth.password);
  form.set("doi_batch_id", batchId);
  form.set("type", "result");
  const { status, body } = await post(`${host(auth.test)}/servlet/submissionDownload`, form);
  const empty = { records: 0, success: 0, warning: 0, failure: 0 };
  const denied = status ? authMessage(status, body) : "";
  if (!status || denied || status >= 500) return { status: "error", message: denied || body.slice(0, 300) || `Crossref answered with HTTP ${status}.`, httpStatus: status, counts: empty, diagnostics: [], log: "" };
  return parseResult(body, status);
}

export async function checkCrossrefLogin(auth: CrossrefLogin) {
  const form = new FormData();
  form.set("usr", auth.login);
  form.set("pwd", auth.password);
  form.set("doi_batch_id", `aq-credential-check-${Date.now().toString(36)}`);
  form.set("type", "result");
  const { status, body } = await post(`${host(auth.test)}/servlet/submissionDownload`, form);
  if (!status) return { ok: false, message: body };
  const denied = authMessage(status, body);
  if (denied) return { ok: false, message: denied };
  if (status >= 500) return { ok: false, message: `Crossref answered with HTTP ${status}. Try again later.` };
  return { ok: true, message: `Crossref accepted these credentials on the ${auth.test ? "test" : "live"} system. Nothing was deposited.` };
}
