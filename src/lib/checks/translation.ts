import type { ArticleDTO } from "@/lib/types";
import { defaultTranslationLanguage, isRtl, languageLabel } from "@/lib/rtl";
import type { Check } from "@/lib/checks/run";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function translationChecks(article: ArticleDTO): Check[] {
  const lang = article.language || "en";
  const t = article.translation;
  const tLang = t.language || defaultTranslationLanguage(lang);
  const checks: Check[] = [];
  const add = (id: string, ok: boolean, bad: string, good: string) => checks.push({ id, severity: ok ? "pass" : "warning", area: "Details", message: ok ? good : bad, step: "details" });
  const hasAny = Boolean(t.title.trim() || t.abstract.trim() || t.keywords.length);
  if (hasAny && tLang === lang) add("trans-lang", false, `The translated title and abstract are marked as ${languageLabel(lang)}, the article’s own language. Pick the language they are written in.`, "");
  if (lang.split("-")[0] === "en") return checks;
  const name = languageLabel(lang);
  const english = tLang === "en";
  const why = isRtl(lang) ? `HJRS, Crossref and most indexers expect it for ${name} articles.` : "Indexers expect it for articles not in English.";
  add("trans-title", english && t.title.trim().length > 0, `Add an English title. ${why}`, "English title is present.");
  add("trans-abstract", english && words(t.abstract) >= 50, `Add an English abstract of at least 50 words. ${why}`, "English abstract is present.");
  add("trans-keywords", english && t.keywords.length >= 3, "Add 3 or more English keywords.", `${t.keywords.length} English keywords.`);
  return checks;
}
