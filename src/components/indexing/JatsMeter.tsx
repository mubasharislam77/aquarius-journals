import { jatsSample } from "@/lib/indexing/jats";
import { Meter } from "@/components/indexing/EvidenceBits";

export async function JatsMeter({ journalId, userId }: { journalId: string; userId: string }) {
  const s = await jatsSample(journalId, userId);
  if (!s.checked) return <p className="text-xs text-slate-400">JATS validity: no articles in production yet.</p>;
  if (!s.available) return <p className="text-xs text-slate-400">JATS validity: the schema validator isn’t available on this server.</p>;
  return <Meter label="JATS 1.3 valid (latest articles)" n={s.valid} d={s.checked} />;
}
