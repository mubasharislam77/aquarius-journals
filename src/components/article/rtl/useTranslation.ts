"use client";

import { useCallback, useState } from "react";
import { saveTranslation } from "@/app/actions/translation";
import { defaultTranslationLanguage } from "@/lib/rtl";
import type { Translation } from "@/lib/types";
import { useAutosave } from "@/components/article/autosave";

export function useTranslation(articleId: string, initial: Translation, articleLanguage: string) {
  const [value, setValue] = useState<Translation>(() => ({ ...initial, language: initial.language || defaultTranslationLanguage(articleLanguage) }));
  const save = useCallback((v: Translation) => saveTranslation(articleId, v), [articleId]);
  const { status, error } = useAutosave(value, save);
  const set = <K extends keyof Translation>(key: K, next: Translation[K]) => setValue((prev) => ({ ...prev, [key]: next }));
  return { value, set, status, error };
}
