import "server-only";
import { Integration, type OjsVersion } from "@/lib/models/integration";
import { tryDecrypt } from "@/lib/crypto";
import { defaultLocale, type NativeOptions } from "@/lib/export/ojs-native";
import { landingUrl } from "@/lib/export/ojs-common";
import type { IntegrationView, OjsVersionName } from "@/lib/export/ojs-types";
import type { ArticleDTO, JournalDTO } from "@/lib/types";

type Stored = {
  ojs?: Partial<Record<"baseUrl" | "journalPath" | "version" | "apiToken" | "locale" | "sectionRef" | "authorGroupRef" | "genre" | "uploader" | "landingTemplate", string | null>> & { sectionId?: number | null; authorGroupId?: number | null; genreId?: number | null };
  crossref?: Partial<Record<"username" | "role" | "password" | "depositorName" | "registrant" | "email", string | null>> & { testMode?: boolean | null };
  updatedAt?: Date | null;
};

const s = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export async function readIntegration(journalId: string): Promise<Stored | null> {
  return (await Integration.findOne({ journalId }).lean()) as Stored | null;
}

export function toIntegrationView(doc: Stored | null): IntegrationView {
  const o = doc?.ojs ?? {};
  const c = doc?.crossref ?? {};
  const token = o.apiToken ? tryDecrypt(o.apiToken) : null;
  const password = c.password ? tryDecrypt(c.password) : null;
  return {
    ojs: {
      baseUrl: s(o.baseUrl),
      journalPath: s(o.journalPath),
      version: (["3.3", "3.4", "3.5"].includes(s(o.version)) ? s(o.version) : "3.4") as OjsVersionName,
      locale: s(o.locale),
      sectionRef: s(o.sectionRef) || "ART",
      sectionId: n(o.sectionId),
      authorGroupRef: s(o.authorGroupRef) || "Author",
      authorGroupId: n(o.authorGroupId),
      genre: s(o.genre) || "Article Text",
      genreId: n(o.genreId),
      uploader: s(o.uploader),
      landingTemplate: s(o.landingTemplate),
      hasToken: Boolean(o.apiToken),
      tokenError: token && !token.ok ? token.error : "",
    },
    crossref: {
      username: s(c.username),
      role: s(c.role),
      depositorName: s(c.depositorName),
      registrant: s(c.registrant),
      email: s(c.email),
      testMode: c.testMode !== false,
      hasPassword: Boolean(c.password),
      passwordError: password && !password.ok ? password.error : "",
    },
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export function ojsSecrets(doc: Stored | null) {
  const token = doc?.ojs?.apiToken ? tryDecrypt(doc.ojs.apiToken) : null;
  return token?.ok ? token.value : "";
}

export function crossrefSecrets(doc: Stored | null) {
  const c = doc?.crossref ?? {};
  const password = c.password ? tryDecrypt(c.password) : null;
  const username = s(c.username).trim();
  const role = s(c.role).trim();
  return { login: role && username ? `${username}/${role}` : username || role, password: password?.ok ? password.value : "" };
}

export function nativeOptions(view: IntegrationView, journal: JournalDTO, version?: OjsVersion): NativeOptions {
  const v = version ?? view.ojs.version;
  const locale = v === view.ojs.version && view.ojs.locale ? view.ojs.locale : defaultLocale(v, journal.language);
  return { version: v, locale, sectionRef: view.ojs.sectionRef, authorGroupRef: view.ojs.authorGroupRef, genre: view.ojs.genre, uploader: view.ojs.uploader };
}

export function resourceUrlFor(view: IntegrationView, article: ArticleDTO, override?: string) {
  if (override?.trim()) return override.trim();
  return landingUrl({ baseUrl: view.ojs.baseUrl, journalPath: view.ojs.journalPath, template: view.ojs.landingTemplate }, article);
}

export function crossrefHead(view: IntegrationView, journal: JournalDTO, fallbackEmail = "") {
  return {
    depositorName: view.crossref.depositorName || journal.publisher || journal.name,
    registrant: view.crossref.registrant || journal.publisher || journal.name,
    email: view.crossref.email || fallbackEmail,
  };
}

export function isConfigured(view: IntegrationView) {
  return {
    ojs: Boolean(view.ojs.baseUrl && view.ojs.journalPath),
    ojsApi: Boolean(view.ojs.baseUrl && view.ojs.journalPath && view.ojs.hasToken && !view.ojs.tokenError && view.ojs.version !== "3.3"),
    crossref: Boolean((view.crossref.username || view.crossref.role) && view.crossref.hasPassword && !view.crossref.passwordError),
  };
}
