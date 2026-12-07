export type Script = "nastaliq" | "naskh" | "latin";
export type Language = { code: string; label: string; native: string; script: Script };

export const LANGUAGES: Language[] = [
  { code: "en", label: "English", native: "English", script: "latin" },
  { code: "ur", label: "Urdu", native: "اردو", script: "nastaliq" },
  { code: "ar", label: "Arabic", native: "العربية", script: "naskh" },
  { code: "fa", label: "Persian", native: "فارسی", script: "naskh" },
  { code: "ps", label: "Pashto", native: "پښتو", script: "naskh" },
  { code: "sd", label: "Sindhi", native: "سنڌي", script: "naskh" },
  { code: "pa-Arab", label: "Punjabi (Shahmukhi)", native: "پنجابی", script: "nastaliq" },
  { code: "skr", label: "Saraiki", native: "سرائیکی", script: "nastaliq" },
  { code: "bal", label: "Balochi", native: "بلوچی", script: "nastaliq" },
  { code: "fr", label: "French", native: "Français", script: "latin" },
  { code: "de", label: "German", native: "Deutsch", script: "latin" },
  { code: "es", label: "Spanish", native: "Español", script: "latin" },
  { code: "tr", label: "Turkish", native: "Türkçe", script: "latin" },
  { code: "ms", label: "Malay", native: "Bahasa Melayu", script: "latin" },
  { code: "id", label: "Indonesian", native: "Bahasa Indonesia", script: "latin" },
];

const RTL_BASES = new Set(["ar", "ur", "fa", "ps", "sd", "skr", "bal", "ckb", "ug", "dv", "he", "yi", "ks"]);
const NASTALIQ_BASES = new Set(["ur", "skr", "bal", "ks"]);

const parts = (lang: string) => (lang || "").trim().split(/[-_]/);

export function isRtl(lang: string) {
  const [base, script] = parts(lang);
  return RTL_BASES.has(base?.toLowerCase()) || script?.toLowerCase() === "arab";
}

export function dirFor(lang: string): "rtl" | "ltr" {
  return isRtl(lang) ? "rtl" : "ltr";
}

export function scriptFor(lang: string): Script {
  const known = LANGUAGES.find((l) => l.code.toLowerCase() === (lang || "").toLowerCase());
  if (known) return known.script;
  if (!isRtl(lang)) return "latin";
  return NASTALIQ_BASES.has(parts(lang)[0].toLowerCase()) ? "nastaliq" : "naskh";
}

export function languageLabel(lang: string) {
  return LANGUAGES.find((l) => l.code.toLowerCase() === (lang || "").toLowerCase())?.label ?? lang;
}

export function languageOptions(current?: string) {
  return current && !LANGUAGES.some((l) => l.code === current) ? [...LANGUAGES, { code: current, label: current, native: current, script: scriptFor(current) }] : LANGUAGES;
}

export function defaultTranslationLanguage(lang: string) {
  return parts(lang)[0].toLowerCase() === "en" || !lang ? "ur" : "en";
}

export function translationOf(article: { language: string; translation?: { language: string; title: string; abstract: string; keywords: string[] } }) {
  const t = article.translation;
  if (!t || (!t.title.trim() && !t.abstract.trim() && !t.keywords.length)) return null;
  const language = t.language || defaultTranslationLanguage(article.language);
  return { ...t, language, dir: dirFor(language), script: scriptFor(language) };
}
