"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { Integration } from "@/lib/models/integration";
import { encryptSecret } from "@/lib/crypto";
import { crossrefSecrets, ojsSecrets, readIntegration, toIntegrationView } from "@/lib/export/ojs-settings";
import { probeOjs, safeBaseUrl, type OjsProbe } from "@/lib/export/ojs-api";
import { checkCrossrefLogin } from "@/lib/export/crossref-deposit";
import { AccessError, requireJournalMember } from "@/app/actions/access";

export type SettingsState = { error?: string; fields?: Record<string, string[] | undefined>; savedAt?: string } | undefined;
export type TestResult = { ok: boolean; message: string; probe?: Omit<OjsProbe, "ok" | "message"> };

const optionalId = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().positive({ error: "Use a whole number." }).nullable());
const text = (max: number) => z.string().trim().max(max).default("");

const OjsSchema = z.object({
  baseUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || safeBaseUrl(v), { error: "Use the full address, for example https://journals.example.edu" })
    .transform((v) => v.replace(/\/+$/, "").replace(/\/index\.php$/, ""))
    .default(""),
  journalPath: z.string().trim().max(64).regex(/^[A-Za-z0-9_-]*$/, { error: "Only letters, numbers, - and _ (the part after index.php/)." }).default(""),
  version: z.enum(["3.3", "3.4", "3.5"]),
  apiToken: text(4000),
  clearToken: z.string().optional(),
  locale: z.string().trim().max(20).regex(/^([a-z]{2,3}([_-][A-Za-z]{2,4})?)?$/, { error: "Use a locale code like en or en_US." }).default(""),
  sectionRef: z.string().trim().min(1, { error: "Enter the section abbreviation, for example ART." }).max(40),
  sectionId: optionalId,
  authorGroupRef: z.string().trim().min(1, { error: "Enter the author role name, usually Author." }).max(80),
  authorGroupId: optionalId,
  genre: z.string().trim().min(1, { error: "Enter the file component name, usually Article Text." }).max(80),
  genreId: optionalId,
  uploader: z.string().trim().max(80).regex(/^[\w.@+-]*$/, { error: "Use the OJS username exactly." }).default(""),
  landingTemplate: text(400).refine((v) => !v || /^https?:\/\/\S+$/.test(v.replace(/\{\w+\}/g, "x")), { error: "Start with https:// and use {base}, {path}, {urlPath} or {doi}." }),
});

const CrossrefSchema = z.object({
  username: text(200),
  role: z.string().trim().max(100).regex(/^[\w.-]*$/, { error: "A role name has no spaces or slashes." }).default(""),
  password: z.string().max(400).default(""),
  clearPassword: z.string().optional(),
  depositorName: text(200),
  registrant: text(200),
  email: z.string().trim().max(200).refine((v) => !v || /^\S+@\S+\.\S+$/.test(v), { error: "Enter a valid email address." }).default(""),
  testMode: z.preprocess((v) => v === "on" || v === "true", z.boolean()).default(false),
});

async function ownerOf(journalId: string) {
  const { userId, journal } = await requireJournalMember(journalId, "journal.settings");
  return { userId, journalId: journal._id.toString() };
}

async function save(journalId: string, apply: (userId: string) => Record<string, unknown>): Promise<SettingsState> {
  try {
    const { userId } = await ownerOf(journalId);
    await Integration.updateOne({ journalId }, { $set: { ...apply(userId), updatedBy: userId } }, { upsert: true });
  } catch (error) {
    if (error instanceof AccessError) return { error: error.message };
    console.error(error);
    return { error: error instanceof Error && /INTEGRATIONS_KEY|SESSION_SECRET/.test(error.message) ? error.message : "Couldn’t save the settings. Try again." };
  }
  refresh();
  return { savedAt: new Date().toISOString() };
}

export async function saveOjsSettings(journalId: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = OjsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const { apiToken, clearToken, ...rest } = parsed.data;
  return save(journalId, () => {
    const set: Record<string, unknown> = Object.fromEntries(Object.entries(rest).map(([k, v]) => [`ojs.${k}`, v]));
    if (apiToken) set["ojs.apiToken"] = encryptSecret(apiToken);
    else if (clearToken === "1") set["ojs.apiToken"] = "";
    return set;
  });
}

export async function saveCrossrefSettings(journalId: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = CrossrefSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const { password, clearPassword, ...rest } = parsed.data;
  return save(journalId, () => {
    const set: Record<string, unknown> = Object.fromEntries(Object.entries(rest).map(([k, v]) => [`crossref.${k}`, v]));
    if (password) set["crossref.password"] = encryptSecret(password);
    else if (clearPassword === "1") set["crossref.password"] = "";
    return set;
  });
}

export async function testOjsConnection(journalId: string): Promise<TestResult> {
  try {
    await ownerOf(journalId);
    const doc = await readIntegration(journalId);
    const view = toIntegrationView(doc);
    if (!view.ojs.baseUrl || !view.ojs.journalPath) return { ok: false, message: "Save the OJS address and journal path first." };
    if (view.ojs.tokenError) return { ok: false, message: `${view.ojs.tokenError} Paste the token again.` };
    const token = ojsSecrets(doc);
    if (!token) return { ok: false, message: "Save an API token first (OJS › your profile › API Key)." };
    const { ok, message, ...probe } = await probeOjs({ baseUrl: view.ojs.baseUrl, journalPath: view.ojs.journalPath, token, version: view.ojs.version });
    return { ok, message, probe };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, message: error.message };
    console.error(error);
    return { ok: false, message: "The connection test failed unexpectedly." };
  }
}

export async function testCrossrefConnection(journalId: string): Promise<TestResult> {
  try {
    await ownerOf(journalId);
    const doc = await readIntegration(journalId);
    const view = toIntegrationView(doc);
    if (view.crossref.passwordError) return { ok: false, message: `${view.crossref.passwordError} Enter the password again.` };
    const { login, password } = crossrefSecrets(doc);
    if (!login || !password) return { ok: false, message: "Save a Crossref username (or role) and password first." };
    return await checkCrossrefLogin({ login, password, test: view.crossref.testMode });
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, message: error.message };
    console.error(error);
    return { ok: false, message: "The credential check failed unexpectedly." };
  }
}
