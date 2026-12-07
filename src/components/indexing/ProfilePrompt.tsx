import { NotebookPen } from "lucide-react";
import { ButtonLink } from "@/components/ui/primitives";

export function ProfilePrompt({ journalId }: { journalId: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-aqua-50 to-indigo-50 p-4 ring-1 ring-aqua-200 sm:flex-row sm:items-center sm:p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-aqua-700 shadow-sm ring-1 ring-aqua-100">
        <NotebookPen className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">Complete the journal profile to unlock most criteria</p>
        <p className="text-xs text-slate-600">Frequency, editorial board, peer-review, open-access and ethics policies can’t be read from articles. It takes about ten minutes.</p>
      </div>
      <ButtonLink href={`/journals/${journalId}/indexing/profile`} size="sm">
        Complete profile
      </ButtonLink>
    </div>
  );
}
