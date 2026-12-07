"use client";

import { useCallback, useSyncExternalStore, type CSSProperties } from "react";

export type ViewPrefs = { zoom: number; width: "narrow" | "normal" | "wide"; font: "serif" | "sans"; spacing: "compact" | "normal" | "relaxed" };

const KEY = "aq-editor-view";
export const DEFAULT_VIEW: ViewPrefs = { zoom: 100, width: "normal", font: "serif", spacing: "normal" };
export const ZOOM_MIN = 75;
export const ZOOM_MAX = 150;

const WIDTHS = { narrow: "56ch", normal: "68ch", wide: "86ch" };
const SPACING = { compact: 1.5, normal: 1.75, relaxed: 2.1 };
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: ViewPrefs = DEFAULT_VIEW;

function pick<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function read(): ViewPrefs {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {}
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const v = raw ? (JSON.parse(raw) as Partial<ViewPrefs>) : {};
    const zoom = Math.round(Number(v.zoom));
    cache = {
      zoom: Number.isFinite(zoom) ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom)) : 100,
      width: pick(v.width, ["narrow", "normal", "wide"], "normal"),
      font: pick(v.font, ["serif", "sans"], "serif"),
      spacing: pick(v.spacing, ["compact", "normal", "relaxed"], "normal"),
    };
  } catch {
    cache = DEFAULT_VIEW;
  }
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useViewPrefs() {
  const prefs = useSyncExternalStore(subscribe, read, () => DEFAULT_VIEW);
  const set = useCallback((patch: Partial<ViewPrefs>) => {
    const next = { ...read(), ...patch };
    next.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(next.zoom)));
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
  }, []);
  const style: CSSProperties = { zoom: prefs.zoom / 100, maxWidth: WIDTHS[prefs.width], lineHeight: SPACING[prefs.spacing] };
  return { prefs, set, style, reset: () => set(DEFAULT_VIEW) };
}
