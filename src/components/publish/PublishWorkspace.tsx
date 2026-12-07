"use client";

import type { PublishHistory, ScopeSummary } from "@/lib/export/ojs-types";
import { CrossrefCard } from "@/components/publish/CrossrefCard";
import { OjsCard } from "@/components/publish/OjsCard";
import { HistoryTimeline } from "@/components/publish/HistoryTimeline";
import { usePublishHistory } from "@/components/publish/usePublishHistory";

export function PublishWorkspace({ summary, history }: { summary: ScopeSummary; history: PublishHistory }) {
  const h = usePublishHistory(summary.scope, summary.id, history);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <CrossrefCard s={summary} busy={h.depositing} error={h.error?.kind === "crossref" ? h.error.text : ""} onDeposit={h.deposit} />
        <OjsCard s={summary} busy={h.sending} error={h.error?.kind === "ojs" ? h.error.text : ""} onSend={h.send} onDownload={() => setTimeout(() => void h.reload(), 4000)} />
      </div>
      <HistoryTimeline history={h.history} polling={h.polling} openCount={h.openCount} onCheck={() => void h.checkNow()} />
    </div>
  );
}
