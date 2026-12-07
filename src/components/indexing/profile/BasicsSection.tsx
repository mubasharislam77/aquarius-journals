"use client";

import { Building2, Globe } from "lucide-react";
import { FREQUENCIES, PUBLISHER_TYPES, type JournalProfile } from "@/lib/indexing/types";
import { Section, Select, Text } from "@/components/indexing/profile/fields";
import type { SetField } from "@/components/indexing/profile/useProfile";

const labels = <T extends Record<string, { label: string } | string>>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v : v.label]));

export function BasicsSection({ p, set, homepage }: { p: JournalProfile; set: SetField; homepage: string }) {
  return (
    <>
      <Section id="basics" icon={Building2} title="Journal basics" text="Publishing history and ownership. HEC and the indexes check these first.">
        <Text label="Launch year" value={p.launchYear} onChange={(v) => set("launchYear", v.replace(/\D/g, "").slice(0, 4))} placeholder="2015" />
        <Select label="Publication frequency" value={p.frequency} onChange={(v) => set("frequency", v as JournalProfile["frequency"])} options={labels(FREQUENCIES)} />
        <Select label="Owner type" value={p.publisherType} onChange={(v) => set("publisherType", v as JournalProfile["publisherType"])} options={PUBLISHER_TYPES} hint="HEC registers HEI, institute and society journals" />
        <Text label="Country of publication" value={p.country} onChange={(v) => set("country", v)} placeholder="Pakistan" />
        <Text label="Owning institution" value={p.institution} onChange={(v) => set("institution", v)} placeholder="University of Management and Technology" hint="Used to count self-institutional papers" wide />
        <Text label="Other names for the institution" value={p.institutionAliases} onChange={(v) => set("institutionAliases", v)} placeholder="UMT, Univ. of Management & Technology" hint="Comma-separated" wide />
        <Text label="Subject areas" value={p.subjects} onChange={(v) => set("subjects", v)} placeholder="Management, Economics" wide />
      </Section>
      <Section id="website" icon={Globe} title="Website and contact" text={homepage ? `Pages on ${homepage}. Change the homepage in journal settings.` : "Add the journal homepage in journal settings, then link its key pages here."}>
        <Text label="Aims and scope page" type="url" value={p.aimsScopeUrl} onChange={(v) => set("aimsScopeUrl", v)} />
        <Text label="Author guidelines page" type="url" value={p.authorGuidelinesUrl} onChange={(v) => set("authorGuidelinesUrl", v)} />
        <Text label="Editorial board page" type="url" value={p.boardUrl} onChange={(v) => set("boardUrl", v)} />
        <Text label="Editorial contact email" type="email" value={p.contactEmail} onChange={(v) => set("contactEmail", v)} placeholder="editor@journal.edu.pk" />
        <Text label="Postal address" value={p.contactAddress} onChange={(v) => set("contactAddress", v)} placeholder="C-II, Johar Town, Lahore, Pakistan" wide />
      </Section>
    </>
  );
}
