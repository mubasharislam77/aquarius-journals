"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import * as z from "zod";
import { Journal } from "@/lib/models";
import { CITATION_STYLES, GALLEY_TEMPLATES, REF_DISPLAY } from "@/lib/types";
import { guard, requireJournalMember, requireUserId, type ActionResult } from "@/app/actions/access";

const issn = z.string().trim().toUpperCase().regex(/^(\d{4}-\d{3}[\dX])?$/, { error: "ISSN looks like 1234-567X." });

const JournalSchema = z.object({
  name: z.string().trim().min(2, { error: "Give the journal a name." }).max(200),
  abbreviation: z.string().trim().max(60).default(""),
  publisher: z.string().trim().max(200).default(""),
  issnPrint: issn.default(""),
  issnOnline: issn.default(""),
  doiPrefix: z.string().trim().regex(/^(10\.\d{4,9})?$/, { error: "A DOI prefix looks like 10.12345." }).default(""),
  citationStyle: z.enum(Object.keys(CITATION_STYLES) as [keyof typeof CITATION_STYLES]).default("apa"),
  license: z.string().trim().max(300).default(""),
  language: z.string().trim().min(2).max(10).default("en"),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0e7490"),
  homepage: z.string().trim().max(300).regex(/^(https?:\/\/\S+)?$/, { error: "Use a full address starting with https://" }).default(""),
  refDisplay: z.enum(Object.keys(REF_DISPLAY) as [keyof typeof REF_DISPLAY]).default("structured"),
  template: z.enum(Object.keys(GALLEY_TEMPLATES) as [keyof typeof GALLEY_TEMPLATES]).default("scholarly"),
  crossmark: z.preprocess((v) => v === "on" || v === "true", z.boolean()).default(false),
});

export type JournalFormState = { error?: string; fields?: Record<string, string[] | undefined>; savedAt?: string } | undefined;

export async function createJournal(_: JournalFormState, form: FormData): Promise<JournalFormState> {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    redirect("/login");
  }
  const parsed = JournalSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const journal = await Journal.create({ ...parsed.data, members: [{ userId, role: "owner" }] });
  redirect(`/journals/${journal._id.toString()}`);
}

export async function updateJournal(journalId: string, _: JournalFormState, form: FormData): Promise<JournalFormState> {
  const parsed = JournalSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const result: ActionResult = await guard(async () => {
    const { journal } = await requireJournalMember(journalId, "journal.settings");
    journal.set(parsed.data);
    await journal.save();
  });
  if (!result.ok) return { error: result.error };
  refresh();
  return { savedAt: result.savedAt };
}
