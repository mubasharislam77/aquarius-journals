import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Download, FileArchive, FileCode2, FileText, FileType2, Globe, Printer, ShieldCheck } from "lucide-react";
import { getArticleBundle } from "@/lib/dal";
import { runChecks, summarize } from "@/lib/checks/run";
import { Card, PanelSkeleton, Skeleton, buttonClass } from "@/components/ui/primitives";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { StepShell } from "@/components/article/StepShell";
import { PublishPanel } from "@/components/publish/PublishPanel";

export const metadata: Metadata = { title: "Export" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/export">["params"] }) {
  const { articleId } = await params;
  const { bundle } = await getArticleBundle(articleId);
  const { article } = bundle;
  const checks = await runChecks(bundle);
  const { errors, warnings, score } = summarize(checks);
  const schema = checks.find((c) => c.id === "jats-schema");
  const base = `/api/articles/${article.id}/export`;
  const figures = article.body.filter((b) => b.role === "image" && b.assetId).length;
  const files = [
    { icon: FileArchive, tint: "from-indigo-500 to-aqua-500", title: "Publication package", tag: "Recommended", text: `Everything for OJS in one ZIP: XML, HTML galley, ${figures} figure${figures === 1 ? "" : "s"}, ${bundle.supplements.length} supplementary file${bundle.supplements.length === 1 ? "" : "s"} and a manifest.`, href: `${base}/zip`, cta: "Download .zip", download: true },
    { icon: FileCode2, tint: "from-aqua-500 to-aqua-700", title: "JATS XML", text: "JATS 1.3 Publishing XML for OJS, PubMed Central and indexers.", href: `${base}/jats?download=1`, cta: "Download .xml", download: true },
    { icon: Globe, tint: "from-sky-500 to-indigo-500", title: "HTML galley", text: "One self-contained page with images, MathML and Google Scholar tags.", href: `${base}/html?download=1`, cta: "Download .html", download: true },
    { icon: Printer, tint: "from-rose-500 to-orange-500", title: "PDF galley", text: "Opens the print layout. Choose “Save as PDF” in the print dialog.", href: `${base}/print`, cta: "Open print view", download: false },
    { icon: FileType2, tint: "from-blue-600 to-blue-800", title: "Word document", text: "An editable .docx for proofreading and author approval, with footnotes and figures.", href: `${base}/docx`, cta: "Download .docx", download: true },
  ];
  return (
    <StepShell articleId={article.id} step="export" wide description="Download publication files. They are generated fresh from the article every time.">
      <Card className="mb-6 flex flex-col gap-5 overflow-hidden p-5 sm:flex-row sm:items-center sm:p-6">
        <ProgressRing value={score} size={72} stroke={6} />
        <div className="min-w-0 flex-1">
          {errors > 0 ? (
            <p className="flex items-center gap-2 text-base font-semibold text-rose-700">
              <AlertTriangle className="size-5" /> {errors} error{errors === 1 ? "" : "s"} to fix before publishing
            </p>
          ) : (
            <p className="flex items-center gap-2 text-base font-semibold text-emerald-700">
              <CheckCircle2 className="size-5" /> Ready to publish
            </p>
          )}
          <p className="mt-1 text-sm text-slate-500">
            {warnings} warning{warnings === 1 ? "" : "s"} · quality score {score}/100. You can always export a proof.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ring-1 ${schema?.severity === "pass" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}>
              <ShieldCheck className="size-3.5" /> {schema?.severity === "pass" ? "JATS schema valid" : "JATS schema errors"}
            </span>
            {article.xmlSource.enabled && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800 ring-1 ring-amber-200">Using hand-edited XML</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/articles/${article.id}/checks`} className={buttonClass("secondary", "sm")}>
            Review checks
          </Link>
          <Link href={`/articles/${article.id}/xml`} className={buttonClass("secondary", "sm")}>
            XML workspace <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {files.map(({ icon: Icon, tint, title, tag, text, href, cta, download }, i) => (
          <Card key={title} className={`aq-card-hover relative flex flex-col overflow-hidden p-5 ${i === 0 ? "ring-2 ring-aqua-400 md:col-span-2 xl:col-span-1" : ""}`}>
            {tag && <span className="absolute top-4 right-4 rounded-full bg-aqua-50 px-2 py-0.5 text-[11px] font-semibold text-aqua-800 ring-1 ring-aqua-200">{tag}</span>}
            <div className={`mb-4 grid size-12 place-items-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-sm`}>
              <Icon className="size-5" />
            </div>
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 flex-1 text-sm text-slate-500">{text}</p>
            <a href={href} {...(download ? { download: "" } : { target: "_blank", rel: "noreferrer" })} className={buttonClass(i === 0 ? "primary" : "secondary", "md", "mt-5 w-full")}>
              {download ? <Download className="size-4" /> : <FileText className="size-4" />} {cta}
            </a>
          </Card>
        ))}
      </div>
      <Suspense fallback={<Skeleton className="mt-10 h-96 w-full" />}>
        <PublishPanel articleId={article.id} />
      </Suspense>
    </StepShell>
  );
}

export default function ExportPage({ params }: PageProps<"/articles/[articleId]/export">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
