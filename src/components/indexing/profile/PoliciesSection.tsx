"use client";

import { FileLock2, Scale, ShieldCheck } from "lucide-react";
import { ACCESS_MODELS, PEER_REVIEW_TYPES, SUBMISSION_SYSTEMS, type JournalProfile } from "@/lib/indexing/types";
import { Section, Select, Text, Toggle } from "@/components/indexing/profile/fields";
import type { SetField } from "@/components/indexing/profile/useProfile";

const systems = Object.fromEntries(SUBMISSION_SYSTEMS.map((s) => [s, s]));

export function PoliciesSection({ p, set }: { p: JournalProfile; set: SetField }) {
  return (
    <>
      <Section id="policies" icon={Scale} title="Peer review" text="All four schemes ask for a public peer-review policy. HEC and DOAJ expect two reviewers per article.">
        <Select label="Peer-review type" value={p.peerReviewType} onChange={(v) => set("peerReviewType", v as JournalProfile["peerReviewType"])} options={PEER_REVIEW_TYPES} />
        <Text label="Peer-review policy page" type="url" value={p.peerReviewUrl} onChange={(v) => set("peerReviewUrl", v)} />
        <Text label="Reviewers per article" value={p.reviewersPerArticle} onChange={(v) => set("reviewersPerArticle", v.replace(/\D/g, "").slice(0, 1))} placeholder="2" />
        <Select label="Submission system" value={p.submissionSystem} onChange={(v) => set("submissionSystem", v)} options={systems} />
        <Text label="Typical weeks to first decision" value={p.reviewWeeks} onChange={(v) => set("reviewWeeks", v.replace(/\D/g, "").slice(0, 2))} placeholder="8" />
        <Toggle label="International reviewers" text="Manuscripts are reviewed by experts based outside the country (needed for HJRS X)." checked={p.foreignReviewers} onChange={(v) => set("foreignReviewers", v)} />
      </Section>
      <Section id="access" icon={FileLock2} title="Open access, licence and charges" text="DOAJ requires immediate open access and clear copyright and charges. The licence itself is set in journal settings.">
        <Select label="Access model" value={p.accessModel} onChange={(v) => set("accessModel", v as JournalProfile["accessModel"])} options={ACCESS_MODELS} />
        <Text label="Open-access policy page" type="url" value={p.openAccessUrl} onChange={(v) => set("openAccessUrl", v)} />
        <Toggle label="Authors keep copyright" text="“All rights reserved” is not accepted by DOAJ." checked={p.authorsRetainCopyright} onChange={(v) => set("authorsRetainCopyright", v)} />
        <Text label="Copyright terms page" type="url" value={p.copyrightUrl} onChange={(v) => set("copyrightUrl", v)} wide />
        <Toggle label="The journal charges authors (APC or submission fee)" checked={p.apcCharged} onChange={(v) => set("apcCharged", v)} />
        {p.apcCharged && (
          <>
            <Text label="Charge" value={p.apcAmount} onChange={(v) => set("apcAmount", v)} placeholder="PKR 10,000 / USD 50" />
            <Text label="Charges page" type="url" value={p.apcUrl} onChange={(v) => set("apcUrl", v)} />
            <Toggle label="Waivers offered" text="For authors from low-income countries or without funding." checked={p.waiverPolicy} onChange={(v) => set("waiverPolicy", v)} />
          </>
        )}
      </Section>
      <Section id="ethics" icon={ShieldCheck} title="Ethics and plagiarism" text="Scopus and Web of Science ask for a publication-ethics statement; HEC inspects similarity reports.">
        <Text label="Similarity-check tool" value={p.plagiarismTool} onChange={(v) => set("plagiarismTool", v)} placeholder="Turnitin, iThenticate" />
        <Text label="Maximum similarity accepted (%)" value={p.similarityLimit} onChange={(v) => set("similarityLimit", v.replace(/\D/g, "").slice(0, 2))} placeholder="19" />
        <Text label="Plagiarism policy page" type="url" value={p.plagiarismUrl} onChange={(v) => set("plagiarismUrl", v)} />
        <Text label="Publication-ethics statement" type="url" value={p.ethicsUrl} onChange={(v) => set("ethicsUrl", v)} />
        <Text label="Corrections and retractions policy" type="url" value={p.correctionsUrl} onChange={(v) => set("correctionsUrl", v)} wide />
        <Toggle label="COPE member" text="Committee on Publication Ethics membership." checked={p.copeMember} onChange={(v) => set("copeMember", v)} />
      </Section>
    </>
  );
}
