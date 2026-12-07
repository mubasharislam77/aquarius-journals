import { isRtl, scriptFor, type Script } from "@/lib/rtl";

export type GalleyLabels = {
  abstract: string;
  keywords: string;
  references: string;
  notes: string;
  declarations: string;
  supplements: string;
  received: string;
  accepted: string;
  published: string;
  volume: string;
  issue: string;
  pages: string;
  corresponding: string;
  license: string;
};

const EN: GalleyLabels = {
  abstract: "Abstract",
  keywords: "Keywords",
  references: "References",
  notes: "Notes",
  declarations: "Declarations",
  supplements: "Supplementary material",
  received: "Received",
  accepted: "Accepted",
  published: "Published",
  volume: "Vol.",
  issue: "No.",
  pages: "pp.",
  corresponding: "Corresponding author",
  license: "License",
};

const UR: GalleyLabels = {
  abstract: "خلاصہ",
  keywords: "کلیدی الفاظ",
  references: "حوالہ جات",
  notes: "حواشی",
  declarations: "اعلانات",
  supplements: "ضمنی مواد",
  received: "موصول",
  accepted: "منظور",
  published: "اشاعت",
  volume: "جلد",
  issue: "شمارہ",
  pages: "صفحات",
  corresponding: "رابطہ مصنف",
  license: "لائسنس",
};

const AR: GalleyLabels = {
  abstract: "الملخص",
  keywords: "الكلمات المفتاحية",
  references: "المراجع",
  notes: "الحواشي",
  declarations: "الإقرارات",
  supplements: "مواد إضافية",
  received: "تاريخ الاستلام",
  accepted: "تاريخ القبول",
  published: "تاريخ النشر",
  volume: "المجلد",
  issue: "العدد",
  pages: "الصفحات",
  corresponding: "المؤلف المراسل",
  license: "الترخيص",
};

const FA: GalleyLabels = {
  abstract: "چکیده",
  keywords: "کلیدواژه‌ها",
  references: "منابع",
  notes: "یادداشت‌ها",
  declarations: "اعلامیه‌ها",
  supplements: "مواد تکمیلی",
  received: "دریافت",
  accepted: "پذیرش",
  published: "انتشار",
  volume: "دوره",
  issue: "شماره",
  pages: "صفحات",
  corresponding: "نویسنده مسئول",
  license: "مجوز",
};

const BY_BASE: Record<string, GalleyLabels> = { ur: UR, skr: UR, bal: UR, pa: UR, ar: AR, fa: FA };

export function galleyLabels(lang: string): GalleyLabels {
  const base = (lang || "").split(/[-_]/)[0].toLowerCase();
  if (base === "pa" && !isRtl(lang)) return EN;
  return BY_BASE[base] ?? EN;
}

export const ARABIC_RANGE = "U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFC";

const FAMILY: Record<Exclude<Script, "latin">, string> = {
  nastaliq: '"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Urdu Typesetting"',
  naskh: '"Noto Naskh Arabic","Traditional Arabic","Arabic Typesetting"',
};

const SANS = [".masthead", ".type", ".authors", ".affs", ".info", ".kwds", "h2", "h3", "h4", "figcaption", "table", ".eq-label", ".supplements ul", "footer", "sup.fnref a"];

function scriptRules(script: Exclude<Script, "latin">, scopes: string[]) {
  const family = FAMILY[script];
  const nastaliq = script === "nastaliq";
  const sel = (inner: string[]) => scopes.flatMap((scope) => inner.map((s) => `${scope} ${s}`)).join(",");
  return `
${scopes.join(",")}{font-family:${family},"Iowan Old Style","Palatino Linotype",Georgia,serif;line-height:${nastaliq ? 2.2 : 1.9}}
${sel(SANS)}{font-family:${family},system-ui,sans-serif}
${sel(["h1", "h2", "h3", "h4"])}{line-height:${nastaliq ? 1.9 : 1.5};font-style:normal}
${sel([".authors", ".affs", ".kwds", "figcaption", "table", "ol.refs", ".notes ol"])}{line-height:${nastaliq ? 2 : 1.7}}`;
}

const RTL_LAYOUT = `
[dir=rtl] .masthead span:last-child{text-align:left}
[dir=rtl] p{text-align:justify;text-align-last:start}
[dir=rtl] th,[dir=rtl] td{text-align:right}
[dir=rtl] ol.refs{padding-left:0;padding-right:28px}
[dir=rtl] .notes ol{padding-left:0;padding-right:24px}
[dir=rtl] .orcid{margin-left:0;margin-right:3px}
[dir=rtl] .disp-formula{direction:ltr}
[dir=rtl] .ltr,[dir=rtl] .info a,[dir=rtl] .doi{direction:ltr;unicode-bidi:isolate}
[dir=rtl] h1,[dir=rtl] h2,[dir=rtl] h3,[dir=rtl] .type,[dir=rtl] .masthead{letter-spacing:0;text-transform:none}
ol.refs li[dir=ltr]{text-align:left}
`;

const TRANS_CSS = `
.trans[dir=ltr]{border-left:3px solid var(--accent);border-right:0;padding:4px 0 4px 20px}
.trans[dir=rtl]{border-left:0;border-right:3px solid var(--accent);padding:4px 20px 4px 0}
.trans-title{font-size:19px;line-height:1.45;color:var(--muted);margin:2px 0 14px;font-weight:500}
.trans-title[dir=rtl]{line-height:2}
.trans[dir=ltr],ol.refs li[dir=ltr]{line-height:1.7}
`;

const ABSTRACT_RTL = "[dir=rtl] .abstract:not(.trans){border-left:0;border-right:3px solid var(--accent);padding:4px 20px 4px 0}";

const safe = (lang: string) => lang.replace(/[^A-Za-z0-9-]/g, "");

export function rtlGalleyCss(lang: string, translationLang?: string, classic = false) {
  const main = scriptFor(lang);
  const trans = translationLang ? scriptFor(translationLang) : "latin";
  const out: string[] = [];
  if (main !== "latin") out.push(scriptRules(main, ["body"]), "body{font-size:18px}");
  if (trans !== "latin" && translationLang) out.push(scriptRules(trans, [`.trans[lang="${safe(translationLang)}"]`, `.trans-title[lang="${safe(translationLang)}"]`]));
  if (main !== "latin" || trans !== "latin" || isRtl(lang)) out.push(RTL_LAYOUT, classic ? "" : ABSTRACT_RTL);
  if (translationLang) out.push(TRANS_CSS);
  return out.join("\n");
}

export function scriptsUsed(lang: string, translationLang?: string) {
  const set = new Set<Exclude<Script, "latin">>();
  for (const l of [lang, translationLang]) {
    const s = l ? scriptFor(l) : "latin";
    if (s !== "latin") set.add(s);
  }
  return [...set];
}

const WORD_BIDI: Record<string, string> = { ur: "ur-PK", ar: "ar-SA", fa: "fa-IR", ps: "ps-AF", sd: "sd-Arab-PK", pa: "pa-Arab-PK", skr: "skr-PK", bal: "bal-PK" };

export function wordBidiLanguage(lang: string, translationLang?: string) {
  const pick = [lang, translationLang].find((l) => l && isRtl(l));
  return pick ? (WORD_BIDI[pick.split(/[-_]/)[0].toLowerCase()] ?? pick) : "ar-SA";
}

export function wordComplexFont(lang: string, translationLang?: string) {
  const scripts = scriptsUsed(lang, translationLang);
  return scripts[0] === "nastaliq" ? "Noto Nastaliq Urdu" : scripts[0] === "naskh" ? "Noto Naskh Arabic" : "Times New Roman";
}
