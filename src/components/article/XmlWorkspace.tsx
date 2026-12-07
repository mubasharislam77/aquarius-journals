"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, Copy, Download, FileCode2, Loader2, Lock, PencilLine, RefreshCw, Save, ShieldCheck, XCircle } from "lucide-react";
import { regenerateXml, saveXmlSource, validateXml, type XmlReport } from "@/app/actions/xml";
import { Button, Card } from "@/components/ui/primitives";

type Props = { articleId: string; generated: string; source: { enabled: boolean; xml: string; editedAt: string | null }; fileName: string };

export function XmlWorkspace({ articleId, generated, source, fileName }: Props) {
  const [custom, setCustom] = useState(source.enabled);
  const [text, setText] = useState(source.enabled && source.xml ? source.xml : generated);
  const [savedText, setSavedText] = useState(source.enabled ? source.xml : "");
  const [report, setReport] = useState<XmlReport | null>(null);
  const [message, setMessage] = useState("");
  const [validating, startValidate] = useTransition();
  const [saving, startSave] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => text.split("\n").length, [text]);
  const errorLines = useMemo(() => new Set((report?.errors ?? []).map((e) => e.line).filter(Boolean)), [report]);
  const dirty = custom && text !== savedText;

  const validate = (xml = text) =>
    startValidate(async () => {
      const r = await validateXml(articleId, xml);
      if ("error" in r) setMessage(r.error);
      else setReport(r);
    });

  useEffect(() => {
    validate(source.enabled && source.xml ? source.xml : generated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jump = (line: number | null) => {
    const el = area.current;
    if (!el || !line) return;
    const before = text.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    const end = before + (text.split("\n")[line - 1]?.length ?? 0);
    el.focus();
    el.setSelectionRange(before, end);
    el.scrollTop = Math.max(0, (line - 6) * 20);
  };

  const persist = (enabled: boolean, xml: string) =>
    startSave(async () => {
      const r = await saveXmlSource(articleId, enabled, xml);
      if (!r.ok) return setMessage(r.error);
      setMessage(enabled ? "Saved. Exports now use this XML." : "Exports use the XML generated from the article again.");
      setSavedText(enabled ? xml : "");
      setCustom(enabled);
      if (!enabled) setText(xml);
      validate(xml);
    });

  const reload = () =>
    startSave(async () => {
      const r = await regenerateXml(articleId);
      if ("error" in r) return setMessage(r.error);
      setText(r.xml);
      setMessage("Loaded the latest XML from the article. Save to keep it.");
      validate(r.xml);
    });

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "application/xml" }));
    Object.assign(document.createElement("a"), { href: url, download: fileName }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm">
            <button onClick={() => custom && window.confirm("Stop using the hand-edited XML? Exports will use the XML generated from the article.") && persist(false, generated)} className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium", !custom ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
              <Lock className="size-3.5" /> Generated
            </button>
            <button onClick={() => !custom && setCustom(true)} className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium", custom ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
              <PencilLine className="size-3.5" /> Hand-edited
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => validate()} disabled={validating}>
              {validating ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />} Validate
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(text).then(() => setMessage("Copied."))}>
              <Copy className="size-3.5" /> Copy
            </Button>
            <Button variant="secondary" size="sm" onClick={download}>
              <Download className="size-3.5" /> Download
            </Button>
            {custom && (
              <>
                <Button variant="secondary" size="sm" onClick={reload} disabled={saving}>
                  <RefreshCw className="size-3.5" /> Reload from article
                </Button>
                <Button size="sm" onClick={() => persist(true, text)} disabled={saving || (!dirty && source.enabled)}>
                  {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
                </Button>
              </>
            )}
          </div>
        </div>
        {custom && !source.enabled && savedText === "" && (
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
            <AlertTriangle className="mt-px size-3.5 shrink-0" /> Hand-editing is for last-mile fixes. Once you save, exports use this XML and changes in the other steps won’t appear in it until you reload from the article.
          </p>
        )}
        {message && <p className="text-xs text-slate-600">{message}</p>}
        <div className="aq-keep flex h-[70vh] overflow-hidden rounded-2xl bg-navy-950 ring-1 ring-slate-800">
          <div ref={gutter} className="w-12 shrink-0 overflow-hidden border-r border-white/5 py-3 text-right font-mono text-[12px] leading-5 text-slate-600 select-none">
            {Array.from({ length: lines }, (_, i) => (
              <div key={i} className={clsx("pr-2", errorLines.has(i + 1) && "bg-rose-500/20 text-rose-300")}>
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            ref={area}
            value={text}
            readOnly={!custom}
            onChange={(e) => setText(e.target.value)}
            onScroll={(e) => gutter.current && (gutter.current.scrollTop = e.currentTarget.scrollTop)}
            spellCheck={false}
            wrap="off"
            className={clsx("min-w-0 flex-1 resize-none bg-transparent px-3 py-3 font-mono text-[12px] leading-5 text-aqua-100 outline-none", !custom && "cursor-default text-slate-300")}
            aria-label="JATS XML"
          />
        </div>
      </div>
      <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileCode2 className="size-4 text-aqua-600" /> JATS 1.3 validation
          </h3>
          {!report ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" /> Checking…
            </p>
          ) : report.valid ? (
            <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="size-4" /> Valid
              </div>
              <p className="mt-1 text-xs">Matches the JATS Journal Publishing 1.3 schema with MathML 3 · {report.ms} ms</p>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800 ring-1 ring-rose-200">
                <XCircle className="size-4" /> {report.wellFormed ? `${report.errors.length} schema error${report.errors.length === 1 ? "" : "s"}` : "Not well-formed XML"}
              </div>
              <ul className="max-h-[50vh] space-y-1.5 overflow-y-auto">
                {report.errors.map((e, i) => (
                  <li key={i}>
                    <button onClick={() => jump(e.line)} className="w-full rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                      {e.line && <span className="mr-1.5 font-mono font-semibold text-rose-600">L{e.line}</span>}
                      {e.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {report && !report.schemaAvailable && <p className="mt-2 text-xs text-amber-700">The schema files are missing on the server, so only well-formedness was checked.</p>}
        </Card>
        <Card className="p-5 text-xs leading-relaxed text-slate-500">
          <p>
            <b className="text-slate-700">Generated</b> XML is rebuilt from the article every time, so it always matches the other steps.
          </p>
          <p className="mt-2">
            <b className="text-slate-700">Hand-edited</b> XML is saved separately and used for every export until you switch back. Use it for fixes Aquarius can’t express yet.
          </p>
          {source.editedAt && <p className="mt-2 text-slate-400">Last saved {new Date(source.editedAt).toLocaleString("en-GB")}</p>}
        </Card>
      </aside>
    </div>
  );
}
