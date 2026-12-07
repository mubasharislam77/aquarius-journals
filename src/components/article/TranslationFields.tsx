"use client";

import { Languages } from "lucide-react";
import type { ArticleDTO } from "@/lib/types";
import { dirFor, isRtl, languageLabel, languageOptions } from "@/lib/rtl";
import { Card, Field, inputClass } from "@/components/ui/primitives";
import { SaveIndicator } from "@/components/article/autosave";
import { KeywordInput } from "@/components/article/KeywordInput";
import { langClass } from "@/components/article/rtl/langScope";
import { useTranslation } from "@/components/article/rtl/useTranslation";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function TranslationFields({ article, articleLanguage }: { article: ArticleDTO; articleLanguage: string }) {
  const { value, set, status, error } = useTranslation(article.id, article.translation, articleLanguage);
  const lang = value.language;
  const same = lang === articleLanguage;
  const needsEnglish = isRtl(articleLanguage) && lang !== "en";
  const text = (key: "title" | "abstract") => ({ value: value[key], onChange: (e: { target: { value: string } }) => set(key, e.target.value), dir: dirFor(lang), lang });
  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-200">
            <Languages className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900">Translated title and abstract</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              {isRtl(articleLanguage)
                ? `HJRS, Crossref and most indexers expect an English title, abstract and keywords for ${languageLabel(articleLanguage)} articles.`
                : "A second-language version, for example Urdu, shown in the galley and sent to JATS as trans-title and trans-abstract."}
            </p>
          </div>
        </div>
        <SaveIndicator status={status} error={error} />
      </div>
      <Field label="Translation language" error={same ? "Pick a language other than the article’s own." : false} hint={needsEnglish ? "English is what indexers look for" : undefined}>
        <select value={lang} onChange={(e) => set("language", e.target.value)} className={inputClass}>
          {languageOptions(lang).map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
              {l.native !== l.label ? ` · ${l.native}` : ""}
            </option>
          ))}
        </select>
      </Field>
      <div className={`space-y-4 ${langClass(lang)}`} lang={lang}>
        <Field label="Translated title" hint={`${value.title.length} characters`}>
          <textarea rows={2} {...text("title")} className={`${inputClass} resize-none text-base font-medium`} placeholder={isRtl(lang) ? "ترجمہ شدہ عنوان" : "Title in the second language"} />
        </Field>
        <Field label="Translated abstract" hint={`${words(value.abstract)} words`}>
          <textarea rows={7} {...text("abstract")} className={`${inputClass} leading-relaxed`} placeholder="Separate paragraphs with a blank line." />
        </Field>
        <Field label="Translated keywords" hint={`${value.keywords.length} keywords`}>
          <div dir={dirFor(lang)}>
            <KeywordInput value={value.keywords} onChange={(k) => set("keywords", k)} />
          </div>
        </Field>
      </div>
    </Card>
  );
}
