"use client";

import { useCallback, useState } from "react";
import { Wand2 } from "lucide-react";
import { saveDetails } from "@/app/actions/articles";
import { ARTICLE_STATUSES, ARTICLE_TYPES, type ArticleDTO, type JournalDTO } from "@/lib/types";
import { isValidDoi } from "@/lib/references/parse";
import { Card, Field, inputClass } from "@/components/ui/primitives";
import { SaveIndicator, useAutosave } from "@/components/article/autosave";
import { KeywordInput } from "@/components/article/KeywordInput";
import { SnapshotBar } from "@/components/article/SnapshotBar";
import { SNAPSHOT_FIELDS, type SnapshotField } from "@/lib/snapshot";
import { TranslationFields } from "@/components/article/TranslationFields";
import { langClass } from "@/components/article/rtl/langScope";
import { languageOptions } from "@/lib/rtl";

type Details = Pick<
  ArticleDTO,
  "title" | "subtitle" | "abstract" | "keywords" | "articleType" | "status" | "language" | "doi" | "volume" | "issue" | "fpage" | "lpage" | "elocationId" | "received" | "accepted" | "published" | "license"
>;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function DetailsForm({ article, journal }: { article: ArticleDTO; journal: JournalDTO }) {
  const [d, setD] = useState<Details>({
    title: article.title,
    subtitle: article.subtitle,
    abstract: article.abstract,
    keywords: article.keywords,
    articleType: article.articleType,
    status: article.status,
    language: article.language,
    doi: article.doi,
    volume: article.volume,
    issue: article.issue,
    fpage: article.fpage,
    lpage: article.lpage,
    elocationId: article.elocationId,
    received: article.received,
    accepted: article.accepted,
    published: article.published,
    license: article.license || journal.license,
  });
  const save = useCallback((v: Details) => saveDetails(article.id, v), [article.id]);
  const { status, error } = useAutosave(d, save);
  const set = <K extends keyof Details>(key: K, value: Details[K]) => setD((prev) => ({ ...prev, [key]: value }));
  const text = (key: keyof Details) => ({ value: d[key] as string, onChange: (e: { target: { value: string } }) => set(key, e.target.value as never) });

  const suggestDoi = () => {
    if (!journal.doiPrefix) return;
    const year = (d.published || new Date().toISOString()).slice(0, 4);
    const abbr = (journal.abbreviation || "art").toLowerCase().replace(/[^a-z0-9]/g, "");
    const tail = [d.volume && `v${d.volume}`, d.issue && `i${d.issue}`, d.fpage || d.elocationId].filter(Boolean).join(".") || Math.random().toString(36).slice(2, 7);
    set("doi", `${journal.doiPrefix}/${abbr}.${year}.${tail}`);
  };

  const abstractWords = words(d.abstract);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SnapshotBar
          articleId={article.id}
          current={{
            details: Object.fromEntries(Object.keys(SNAPSHOT_FIELDS).map((k) => [k, d[k as SnapshotField]])) as Pick<Details, SnapshotField>,
            authors: article.authors,
            declarations: article.declarations,
          }}
          onApplied={(s) => setD((prev) => ({ ...prev, ...s.details }))}
        />
        <SaveIndicator status={status} error={error} />
      </div>
      <Card className={`space-y-4 p-6 ${langClass(d.language)}`} lang={d.language}>
        <Field label="Title" hint={`${d.title.length} characters`}>
          <textarea rows={2} {...text("title")} className={`${inputClass} resize-none text-base font-medium`} placeholder="Full article title" />
        </Field>
        <Field label="Subtitle" hint="Optional">
          <input {...text("subtitle")} className={inputClass} />
        </Field>
        <Field label="Abstract" hint={<span className={abstractWords > 300 ? "text-amber-600" : ""}>{abstractWords} words</span>}>
          <textarea rows={9} {...text("abstract")} className={`${inputClass} leading-relaxed`} placeholder="Separate paragraphs with a blank line." />
        </Field>
        <Field label="Keywords" hint={`${d.keywords.length} of 3–10`}>
          <KeywordInput value={d.keywords} onChange={(k) => set("keywords", k)} />
        </Field>
      </Card>

      <Card className="p-6">
        <h3 className="text-sm font-semibold text-slate-900">Classification</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Article type">
            <select {...text("articleType")} className={inputClass}>
              {Object.entries(ARTICLE_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Production status">
            <select {...text("status")} className={inputClass}>
              {Object.entries(ARTICLE_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Language">
            <select {...text("language")} className={inputClass}>
              {languageOptions(d.language).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <TranslationFields article={article} articleLanguage={d.language} />

      <Card className="p-6">
        <h3 className="text-sm font-semibold text-slate-900">Publication</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <Field label="DOI" className="sm:col-span-4" error={d.doi && !isValidDoi(d.doi) ? "A DOI looks like 10.12345/abc.2026.1" : false}>
            <div className="flex gap-2">
              <input {...text("doi")} className={inputClass} placeholder={journal.doiPrefix ? `${journal.doiPrefix}/...` : "10.xxxxx/..."} />
              {journal.doiPrefix && (
                <button type="button" onClick={suggestDoi} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-aqua-700 ring-1 ring-aqua-200 hover:bg-aqua-50">
                  <Wand2 className="size-4" /> Suggest
                </button>
              )}
            </div>
          </Field>
          <Field label="Volume">
            <input {...text("volume")} className={inputClass} />
          </Field>
          <Field label="Issue">
            <input {...text("issue")} className={inputClass} />
          </Field>
          <Field label="First page">
            <input {...text("fpage")} className={inputClass} />
          </Field>
          <Field label="Last page">
            <input {...text("lpage")} className={inputClass} />
          </Field>
          <Field label="Article number" hint="If no pages" className="sm:col-span-2">
            <input {...text("elocationId")} className={inputClass} placeholder="e.g. e1024" />
          </Field>
          <Field label="Licence URL" className="sm:col-span-2">
            <input {...text("license")} className={inputClass} />
          </Field>
          <Field label="Received">
            <input type="date" {...text("received")} className={inputClass} />
          </Field>
          <Field label="Accepted">
            <input type="date" {...text("accepted")} className={inputClass} />
          </Field>
          <Field label="Published" className="sm:col-span-2">
            <input type="date" {...text("published")} className={inputClass} />
          </Field>
        </div>
      </Card>
    </div>
  );
}
