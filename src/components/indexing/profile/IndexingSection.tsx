"use client";

import { Archive, Award } from "lucide-react";
import { ARCHIVING_SERVICES, INDEXES, type JournalProfile } from "@/lib/indexing/types";
import { MultiChips, Section, Select, Text } from "@/components/indexing/profile/fields";
import type { SetField } from "@/components/indexing/profile/useProfile";

export function IndexingSection({ p, set }: { p: JournalProfile; set: SetField }) {
  return (
    <>
      <Section id="archiving" icon={Archive} title="Long-term preservation" text="DOAJ recommends depositing content in a preservation service. OJS journals can join PKP PN for free.">
        <MultiChips label="Archiving services" options={ARCHIVING_SERVICES} value={p.archiving} onChange={(v) => set("archiving", v)} />
        <Text label="Archiving policy page" type="url" value={p.archivingUrl} onChange={(v) => set("archivingUrl", v)} wide />
      </Section>
      <Section id="indexing" icon={Award} title="Indexing already held" text="Your HJRS category follows from these. Record only listings you can show evidence for.">
        <Select label="Current HJRS category" value={p.hjrsCategory} onChange={(v) => set("hjrsCategory", v as JournalProfile["hjrsCategory"])} options={{ W: "W", X: "X", Y: "Y" }} />
        <div className="hidden sm:block" />
        <MultiChips label="Indexed in" options={INDEXES} value={p.indexes} onChange={(v) => set("indexes", v)} />
      </Section>
    </>
  );
}
