import { Check, Minus, X } from "lucide-react";
import { Card } from "@/components/ui/primitives";

type Mark = "yes" | "no" | "manual";

const ROWS: { label: string; native: Mark; v33: Mark; v34: Mark; v35: Mark }[] = [
  { label: "Metadata, abstract, keywords, references", native: "yes", v33: "no", v34: "yes", v35: "yes" },
  { label: "Authors with ORCID and affiliation", native: "yes", v33: "no", v34: "yes", v35: "yes" },
  { label: "Upload article files", native: "yes", v33: "no", v34: "yes", v35: "yes" },
  { label: "Create galleys (HTML, JATS, supplements)", native: "yes", v33: "no", v34: "manual", v35: "manual" },
  { label: "Attach JATS XML to the publication", native: "yes", v33: "no", v34: "no", v35: "yes" },
  { label: "Create or schedule into an issue", native: "yes", v33: "no", v34: "manual", v35: "manual" },
  { label: "DOI on the publication", native: "yes", v33: "no", v34: "yes", v35: "yes" },
];

function Cell({ mark }: { mark: Mark }) {
  if (mark === "yes") return <Check className="mx-auto size-4 text-emerald-600" aria-label="Yes" />;
  if (mark === "manual") return <Minus className="mx-auto size-4 text-amber-600" aria-label="Finish in OJS" />;
  return <X className="mx-auto size-4 text-slate-300" aria-label="No" />;
}

export function OjsCapabilities() {
  return (
    <Card className="overflow-hidden">
      <div className="p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900">What each route can do</h2>
        <p className="mt-1 text-sm text-slate-500">
          The Native XML package works with every OJS version and needs no token: upload it in OJS under Tools › Import/Export › Native XML Plugin. “Send to OJS” uses the REST API, which can’t create galleys or issues in any version.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-2.5 text-left font-medium sm:px-6">Task</th>
              <th className="px-3 py-2.5 font-medium">Native XML</th>
              <th className="px-3 py-2.5 font-medium">API 3.3</th>
              <th className="px-3 py-2.5 font-medium">API 3.4</th>
              <th className="px-3 py-2.5 font-medium">API 3.5</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ROWS.map((r) => (
              <tr key={r.label}>
                <td className="px-5 py-2.5 text-slate-700 sm:px-6">{r.label}</td>
                <td className="px-3"><Cell mark={r.native} /></td>
                <td className="px-3"><Cell mark={r.v33} /></td>
                <td className="px-3"><Cell mark={r.v34} /></td>
                <td className="px-3"><Cell mark={r.v35} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
        <Minus className="mr-1 inline size-3.5 text-amber-600" /> means the API sends the files but an editor finishes the step in OJS.
      </p>
    </Card>
  );
}
