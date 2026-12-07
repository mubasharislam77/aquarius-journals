"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Search, Sparkles } from "lucide-react";
import { applyImport, saveBlocks } from "@/app/actions/articles";
import { BLOCK_ROLES, DECLARATION_KINDS, DECLARATION_LABELS, type Block, type BlockRole, type Equation, type Footnote } from "@/lib/types";
import { ButtonLink, EmptyState } from "@/components/ui/primitives";
import { ReviewSidebar } from "@/components/article/ReviewSidebar";
import { renderTokens, tokenContext } from "@/components/article/TokenHtml";
import { SaveIndicator, useAutosave } from "@/components/article/autosave";
import { ROLE_BY_KEY, ROLE_META } from "@/components/article/roles";
import { langClass } from "@/components/article/rtl/langScope";

const FILTERS = [
  ["all", "All blocks"],
  ["front", "Front matter"],
  ["body", "Body"],
  ["back", "References"],
  ["other", "Ignored"],
] as const;

type Props = { articleId: string; initial: Block[]; equations: Equation[]; footnotes: Footnote[]; warnings: string[]; sourceName: string; language?: string };

export function ReviewEditor({ articleId, initial, equations, footnotes, warnings, sourceName, language = "en" }: Props) {
  const router = useRouter();
  const [blocks, setBlocks] = useState(initial);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [applying, startApply] = useTransition();
  const [applyError, setApplyError] = useState("");
  const [query, setQuery] = useState("");
  const save = useCallback((b: Block[]) => saveBlocks(articleId, b), [articleId]);
  const { status, error } = useAutosave(blocks, save);

  const ctx = useMemo(() => tokenContext(equations, footnotes, blocks.map((b) => b.html)), [equations, footnotes, blocks]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blocks.map((b, i) => ({ b, i })).filter(({ b }) => (filter === "all" || ROLE_META[b.role].group === filter) && (!q || b.text.toLowerCase().includes(q)));
  }, [blocks, filter, query]);
  const counts = useMemo(() => {
    const c = {} as Record<BlockRole, number>;
    blocks.forEach((b) => (c[b.role] = (c[b.role] ?? 0) + 1));
    return c;
  }, [blocks]);

  const setRole = useCallback((ids: Set<string>, role: BlockRole, level?: number) => {
    setBlocks((prev) =>
      prev.map((b) => {
        if (!ids.has(b.id)) return b;
        const next: Block = { ...b, role, level: role === "heading" ? (level ?? (b.level || 1)) : 0 };
        if (role === "declaration") next.kind = b.kind && (DECLARATION_KINDS as readonly string[]).includes(b.kind) ? b.kind : "acknowledgements";
        else delete next.kind;
        return next;
      }),
    );
  }, []);

  const setKind = (id: string, kind: string) => setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, kind } : b)));

  function toggle(index: number, id: string, shift: boolean, meta: boolean) {
    setSelected((prev) => {
      if (shift && anchor !== null) {
        const [a, z] = [Math.min(anchor, index), Math.max(anchor, index)];
        return new Set(blocks.slice(a, z + 1).map((b) => b.id));
      }
      const next = new Set(meta ? prev : []);
      if (meta && prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (!shift) setAnchor(index);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected.size || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "Escape") return setSelected(new Set());
      if (/^[1-3]$/.test(e.key)) return setRole(selected, "heading", Number(e.key));
      const role = ROLE_BY_KEY[e.key.toLowerCase()];
      if (role) {
        e.preventDefault();
        setRole(selected, role);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, setRole]);

  if (!blocks.length) {
    return (
      <EmptyState
        icon={<Sparkles className="size-6" />}
        title="Nothing to review yet"
        description="Import a manuscript first. Its blocks will appear here with a role for each one."
        action={<ButtonLink href={`/articles/${articleId}/import`}>Import manuscript</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0">
        <div className="sticky top-[7.6rem] z-10 -mx-2 mb-4 flex flex-wrap lg:top-[4.5rem] items-center justify-between gap-3 aq-page-tint rounded-2xl bg-[#f6f8fb]/90 px-2 py-2 backdrop-blur">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200 [scrollbar-width:none]">
            {FILTERS.map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} className={clsx("shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition", filter === key ? "bg-navy-900 text-white" : "text-slate-500 hover:text-slate-900")}>
                {label}
              </button>
            ))}
          </div>
          <label className="relative min-w-40 flex-1 sm:max-w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find text"
              className="w-full rounded-xl border-0 bg-white py-2 pr-3 pl-9 text-sm shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-aqua-500 focus:outline-none"
            />
          </label>
          <SaveIndicator status={status} error={error} />
        </div>

        {selected.size > 0 && (
          <div className="aq-keep fixed inset-x-2 bottom-2 z-30 flex items-center gap-1.5 overflow-x-auto rounded-2xl bg-navy-900 p-2 text-white shadow-2xl aq-fade-up [scrollbar-width:none] lg:sticky lg:inset-x-auto lg:top-[8.5rem] lg:bottom-auto lg:z-10 lg:mb-3 lg:flex-wrap lg:shadow-lg">
            <span className="shrink-0 px-2 text-xs font-medium whitespace-nowrap text-slate-300">{selected.size} selected · set role:</span>
            {BLOCK_ROLES.map((role) => (
              <button key={role} onClick={() => setRole(selected, role)} className="shrink-0 rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap text-white/90 hover:bg-white/15 lg:py-1">
                <span className={clsx("mr-1.5 inline-block size-2 rounded-full", ROLE_META[role].dot)} />
                {ROLE_META[role].label}
                <kbd className="ml-1 text-[10px] text-slate-400">{ROLE_META[role].key}</kbd>
              </button>
            ))}
          </div>
        )}

        <div className={clsx("space-y-1.5", langClass(language))} lang={language}>
          {visible.map(({ b, i }) => {
            const meta = ROLE_META[b.role];
            const isSel = selected.has(b.id);
            return (
              <div
                key={b.id}
                onClick={(e) => toggle(i, b.id, e.shiftKey, e.metaKey || e.ctrlKey)}
                className={clsx(
                  "group relative flex cursor-pointer flex-col gap-2 overflow-hidden rounded-xl bg-white py-2.5 pr-3 pl-4 ring-1 transition select-none sm:flex-row sm:gap-3",
                  isSel ? "ring-2 ring-aqua-500" : "ring-slate-200/80 hover:ring-slate-300",
                  b.role === "ignore" && "opacity-55",
                )}
              >
                <span className={clsx("absolute inset-y-0 left-0 w-1", meta.bar)} />
                <div className="w-full shrink-0 sm:w-36" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={b.role}
                    onChange={(e) => setRole(new Set([b.id]), e.target.value as BlockRole)}
                    className={clsx("w-full cursor-pointer rounded-lg border-0 py-1 pr-6 pl-2 text-xs font-semibold ring-1 focus:ring-2 focus:ring-aqua-500", meta.chip)}
                  >
                    {BLOCK_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                  {b.role === "declaration" && (
                    <select
                      value={b.kind ?? "acknowledgements"}
                      onChange={(e) => setKind(b.id, e.target.value)}
                      className="mt-1 w-full cursor-pointer rounded-md border-0 bg-orange-50/60 py-0.5 pr-6 pl-1.5 text-[11px] text-orange-900 ring-1 ring-orange-200"
                    >
                      {DECLARATION_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {DECLARATION_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  )}
                  {b.role === "heading" && (
                    <div className="mt-1 flex gap-0.5">
                      {[1, 2, 3].map((l) => (
                        <button
                          key={l}
                          onClick={() => setRole(new Set([b.id]), "heading", l)}
                          className={clsx("flex-1 rounded-md py-0.5 text-[10px] font-bold", b.level === l ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200")}
                        >
                          H{l}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-sm leading-relaxed break-words text-slate-700">
                  {b.role === "image" && b.assetId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/assets/${b.assetId}`} alt="Imported figure" className="max-h-40 rounded-lg ring-1 ring-slate-200" />
                  ) : (
                    <div
                      className={clsx("aq-prose line-clamp-4", b.role === "heading" && "font-semibold text-slate-900", b.role === "title" && "text-base font-semibold text-slate-900")}
                      dangerouslySetInnerHTML={{ __html: renderTokens(b.html || b.text, ctx) }}
                    />
                  )}
                </div>
                <span className="hidden shrink-0 self-start pt-1 text-[10px] tabular-nums text-slate-300 sm:block">{i + 1}</span>
              </div>
            );
          })}
        </div>
      </div>

      <ReviewSidebar
        blocks={blocks}
        counts={counts}
        warnings={warnings}
        sourceName={sourceName}
        applying={applying}
        applyError={applyError}
        onApply={() =>
          startApply(async () => {
            setApplyError("");
            const result = await applyImport(articleId, blocks);
            if (result.ok) router.push(`/articles/${articleId}/details`);
            else setApplyError(result.error);
          })
        }
      />
    </div>
  );
}
