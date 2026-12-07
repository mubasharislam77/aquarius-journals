"use client";

import { useState } from "react";
import { saveProfile } from "@/app/actions/indexing";
import { useAutosave } from "@/components/article/autosave";
import type { BoardMember, JournalProfile } from "@/lib/indexing/types";

export type SetField = <K extends keyof JournalProfile>(key: K, value: JournalProfile[K]) => void;

const blank = (): BoardMember => ({ id: Math.random().toString(36).slice(2, 10), name: "", role: "Editorial Board Member", affiliation: "", country: "", orcid: "", email: "" });

export function useProfile(journalId: string, initial: JournalProfile) {
  const [profile, setProfile] = useState(initial);
  const save = (value: JournalProfile) => saveProfile(journalId, value);
  const { status, error } = useAutosave(profile, save);
  const set: SetField = (key, value) => setProfile((p) => ({ ...p, [key]: value }));
  const board = {
    add: () => setProfile((p) => ({ ...p, board: [...p.board, blank()] })),
    update: (id: string, patch: Partial<BoardMember>) => setProfile((p) => ({ ...p, board: p.board.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
    remove: (id: string) => setProfile((p) => ({ ...p, board: p.board.filter((m) => m.id !== id) })),
    move: (id: string, by: number) =>
      setProfile((p) => {
        const i = p.board.findIndex((m) => m.id === id);
        const j = i + by;
        if (i < 0 || j < 0 || j >= p.board.length) return p;
        const next = [...p.board];
        [next[i], next[j]] = [next[j], next[i]];
        return { ...p, board: next };
      }),
  };
  return { profile, set, board, status, error };
}
