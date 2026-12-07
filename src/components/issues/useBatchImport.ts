"use client";

import { useSyncExternalStore } from "react";
import { createIssueArticle, discardIssueArticle, finishIssueImport } from "@/app/actions/issues";

export const BATCH_MAX_FILES = 20;
export const BATCH_MAX_BYTES = 25 * 1024 * 1024;
export const BATCH_EXTENSIONS = ["docx", "pdf", "md", "markdown", "txt"];

export type BatchStage = "queued" | "creating" | "reading" | "applying" | "done" | "error";
export type BatchItem = { key: string; name: string; size: number; stage: BatchStage; error: string; articleId: string; title: string; detail: string };

const ext = (name: string) => name.toLowerCase().split(".").pop() ?? "";

function precheck(file: File) {
  const e = ext(file.name);
  if (e === "doc") return "Old .doc files aren’t supported. Save it as .docx.";
  if (!BATCH_EXTENSIONS.includes(e)) return "Use a .docx, .pdf, .md or .txt file.";
  if (file.size > BATCH_MAX_BYTES) return "Files must be 25 MB or smaller.";
  if (!file.size) return "This file is empty.";
  return "";
}

type BatchState = { items: BatchItem[]; running: boolean; notice: string };

const EMPTY: BatchState = { items: [], running: false, notice: "" };
const states = new Map<string, BatchState>();
const listeners = new Set<() => void>();
let seq = 0;

function update(issueId: string, fn: (s: BatchState) => BatchState) {
  states.set(issueId, fn(states.get(issueId) ?? EMPTY));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBatchImport(issueId: string, onImported: (articleId: string, pages: number) => void) {
  const state = useSyncExternalStore(subscribe, () => states.get(issueId) ?? EMPTY, () => EMPTY);
  const { items, running, notice } = state;
  const setItems = (fn: BatchItem[] | ((list: BatchItem[]) => BatchItem[])) => update(issueId, (s) => ({ ...s, items: typeof fn === "function" ? fn(s.items) : fn }));
  const setRunning = (value: boolean) => update(issueId, (s) => ({ ...s, running: value }));
  const setNotice = (value: string) => update(issueId, (s) => ({ ...s, notice: value }));

  const patch = (key: string, p: Partial<BatchItem>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function runOne(item: BatchItem, file: File) {
    patch(item.key, { stage: "creating" });
    const created = await createIssueArticle(issueId);
    if (!created.ok) return patch(item.key, { stage: "error", error: created.error });
    const articleId = created.articleId;
    patch(item.key, { stage: "reading", articleId });
    const fail = async (error: string) => {
      await discardIssueArticle(issueId, articleId);
      patch(item.key, { stage: "error", error, articleId: "" });
    };
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch(`/api/articles/${articleId}/import`, { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as { ok: boolean; error?: string; blocks?: number; images?: number; equations?: number } | null;
      if (!data?.ok) return fail(data?.error ?? "We couldn’t read that file.");
      patch(item.key, { stage: "applying", detail: `${data.blocks ?? 0} blocks · ${data.images ?? 0} images · ${data.equations ?? 0} equations` });
    } catch {
      return fail("The upload was interrupted. Try again.");
    }
    const done = await finishIssueImport(issueId, articleId);
    if (!done.ok) return fail(done.error);
    onImported(articleId, done.pages);
    patch(item.key, { stage: "done", title: done.title });
  }

  async function start(files: File[]) {
    if (states.get(issueId)?.running || !files.length) return;
    const accepted = files.slice(0, BATCH_MAX_FILES);
    setNotice(files.length > BATCH_MAX_FILES ? `Only the first ${BATCH_MAX_FILES} files were taken. Import the rest in another batch.` : "");
    const queue = accepted.map((file) => {
      const error = precheck(file);
      const item: BatchItem = { key: `b${++seq}`, name: file.name, size: file.size, stage: error ? "error" : "queued", error, articleId: "", title: "", detail: "" };
      return { item, file };
    });
    setItems(queue.map((q) => q.item));
    setRunning(true);
    for (const { item, file } of queue) {
      if (item.stage === "error") continue;
      try {
        await runOne(item, file);
      } catch {
        patch(item.key, { stage: "error", error: "Something went wrong. Try again." });
      }
    }
    setRunning(false);
  }

  const clear = () => {
    if (!running) setItems([]);
  };
  return { items, running, notice, start, clear };
}
