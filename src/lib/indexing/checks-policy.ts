import { isValidIssn } from "@/lib/validators";
import { ACCESS_MODELS, PEER_REVIEW_TYPES } from "@/lib/indexing/types";
import { byShare, links, pct, type Check, type Ctx } from "@/lib/indexing/checks-util";
import type { Assessment } from "@/lib/indexing/types";

const has = (v: string) => v.trim().length > 0;
const filled = (c: Ctx, keys: (keyof Ctx["profile"])[]) => keys.filter((k) => has(String(c.profile[k] ?? ""))).length;

function parts(c: Ctx, keys: (keyof Ctx["profile"])[], section: string, labels: string, label: string): Assessment {
  const n = filled(c, keys);
  return {
    status: n === keys.length ? "met" : n > 0 ? "partly" : "missing",
    evidence: n === keys.length ? `${labels}: all recorded.` : `${labels}: ${n} of ${keys.length} recorded.`,
    fix: n === keys.length ? undefined : links.profile(c, section, label),
  };
}

export const policyChecks = {
  issn: (c) => {
    const { print, online } = c.ev.issn;
    const valid = [print, online].filter(isValidIssn);
    if (valid.length) return { status: "met", evidence: `Valid ISSN: ${valid.join(", ")} (checksum verified).` };
    if (print || online) return { status: "missing", evidence: `ISSN ${print || online} fails the checksum.`, fix: links.settings(c, "Correct the ISSN") };
    return { status: "missing", evidence: "No ISSN recorded.", fix: links.settings(c, "Add the ISSN") };
  },
  website: (c) =>
    has(c.journal.homepage)
      ? { status: has(c.profile.aimsScopeUrl) ? "met" : "partly", evidence: has(c.profile.aimsScopeUrl) ? `Website ${c.journal.homepage} with an aims and scope page.` : `Website ${c.journal.homepage}; aims and scope page not linked.`, fix: has(c.profile.aimsScopeUrl) ? undefined : links.profile(c, "website", "Link the aims and scope page") }
      : { status: "missing", evidence: "No journal website recorded.", fix: links.settings(c, "Add the journal website") },
  contact: (c) => parts(c, ["contactEmail", "contactAddress"], "website", "Contact email and postal address", "Add contact details"),
  guidelines: (c) => parts(c, ["authorGuidelinesUrl", "aimsScopeUrl"], "website", "Author guidelines and aims & scope pages", "Link the author guidelines"),
  publisher: (c) =>
    has(c.journal.publisher) ? { status: "met", evidence: `Publisher: ${c.journal.publisher}.` } : { status: "missing", evidence: "Publisher not named.", fix: links.settings(c, "Name the publisher") },
  peerReview: (c, p) => {
    const type = c.profile.peerReviewType;
    const blindOk = !p.blind || type === "double-blind";
    if (!type) return { status: "missing", evidence: "Peer-review type not declared.", fix: links.profile(c, "policies", "Declare the peer-review policy") };
    const ok = has(c.profile.peerReviewUrl) && blindOk;
    return {
      status: ok ? "met" : "partly",
      evidence: `${PEER_REVIEW_TYPES[type]}${has(c.profile.peerReviewUrl) ? ", policy published online" : ", policy page not linked"}${blindOk ? "" : "; HEC expects double-blind review"}.`,
      fix: ok ? undefined : links.profile(c, "policies", "Complete the peer-review policy"),
    };
  },
  foreignReviewers: (c) =>
    c.profile.foreignReviewers
      ? { status: "met", evidence: "Declared: manuscripts are reviewed by experts from outside the country." }
      : { status: "missing", evidence: "Not declared that reviewers from abroad are used.", fix: links.profile(c, "policies", "Record your reviewer pool") },
  openAccess: (c) => {
    const m = c.profile.accessModel;
    if (!m) return { status: "missing", evidence: "Access model not declared.", fix: links.profile(c, "access", "Declare the open-access policy") };
    const ok = m === "full" && has(c.profile.openAccessUrl);
    return { status: ok ? "met" : m === "full" ? "partly" : "missing", evidence: `${ACCESS_MODELS[m]}${has(c.profile.openAccessUrl) ? ", policy online" : ", no policy page linked"}.`, fix: ok ? undefined : links.profile(c, "access", "Complete the open-access policy") };
  },
  onlineAccess: (c) =>
    has(c.journal.homepage) && c.profile.accessModel
      ? { status: "met", evidence: `Content available at ${c.journal.homepage} (${ACCESS_MODELS[c.profile.accessModel].toLowerCase()}).` }
      : { status: has(c.journal.homepage) ? "partly" : "missing", evidence: has(c.journal.homepage) ? "Website recorded; access model not declared." : "No website recorded.", fix: has(c.journal.homepage) ? links.profile(c, "access") : links.settings(c, "Add the journal website") },
  license: (c) => {
    const cc = /creativecommons\.org|^cc[\s-]/i.test(c.journal.license);
    return cc ? { status: "met", evidence: `Creative Commons licence: ${c.journal.license}.` } : { status: "missing", evidence: c.journal.license ? `Licence “${c.journal.license}” is not a Creative Commons licence.` : "No licence set.", fix: links.settings(c, "Choose a CC licence") };
  },
  copyright: (c) =>
    c.profile.authorsRetainCopyright && has(c.profile.copyrightUrl)
      ? { status: "met", evidence: "Authors retain copyright; terms published online." }
      : { status: has(c.profile.copyrightUrl) ? "partly" : "missing", evidence: has(c.profile.copyrightUrl) ? "Copyright terms online, but authors do not retain copyright." : "Copyright terms not linked.", fix: links.profile(c, "access", "State the copyright terms") },
  apc: (c) => {
    if (!c.profile.apcCharged) return has(c.profile.apcUrl) || c.profile.updatedAt ? { status: "met", evidence: "No article processing charges declared." } : { status: "missing", evidence: "Charges not declared yet.", fix: links.profile(c, "access", "Declare any charges") };
    const ok = has(c.profile.apcAmount) && has(c.profile.apcUrl);
    return { status: ok ? "met" : "partly", evidence: `APC ${c.profile.apcAmount || "amount not stated"}${has(c.profile.apcUrl) ? ", published online" : ", not linked"}${c.profile.waiverPolicy ? ", waivers offered" : ""}.`, fix: ok ? undefined : links.profile(c, "access", "Publish the APC details") };
  },
  plagiarism: (c, p) => {
    const limit = Number(c.profile.similarityLimit);
    const tool = has(c.profile.plagiarismTool);
    const within = !p.max || (limit > 0 && limit <= p.max);
    const ok = tool && has(c.profile.plagiarismUrl) && within;
    return {
      status: ok ? "met" : tool || has(c.profile.plagiarismUrl) ? "partly" : "missing",
      evidence: tool ? `Screens with ${c.profile.plagiarismTool}${limit ? `, similarity limit ${limit}%` : ""}${has(c.profile.plagiarismUrl) ? ", policy online" : ", policy not linked"}${within ? "" : `; limit should be ${p.max}% or lower`}.` : "No similarity-check tool declared.",
      fix: ok ? undefined : links.profile(c, "ethics", "Complete the plagiarism policy"),
    };
  },
  ethics: (c) => {
    const n = [has(c.profile.ethicsUrl), c.profile.copeMember, has(c.profile.correctionsUrl)].filter(Boolean).length;
    return { status: n === 3 || (has(c.profile.ethicsUrl) && c.profile.copeMember) ? "met" : n ? "partly" : "missing", evidence: [has(c.profile.ethicsUrl) ? "publication-ethics statement online" : "no ethics statement linked", c.profile.copeMember ? "COPE member" : "not a COPE member", has(c.profile.correctionsUrl) ? "corrections & retractions policy" : "no corrections policy"].join(", ") + ".", fix: n === 3 ? undefined : links.profile(c, "ethics", "Publish the ethics policy") };
  },
  archiving: (c) =>
    c.profile.archiving.length
      ? { status: has(c.profile.archivingUrl) ? "met" : "partly", evidence: `Preserved in ${c.profile.archiving.join(", ")}${has(c.profile.archivingUrl) ? "" : "; policy not linked"}.`, fix: has(c.profile.archivingUrl) ? undefined : links.profile(c, "archiving", "Link the archiving policy") }
      : { status: "missing", evidence: "No long-term preservation service declared (e.g. PKP PN, LOCKSS).", fix: links.profile(c, "archiving", "Choose an archiving service") },
  board: (c, p) => {
    const b = c.ev.board;
    const min = p.min ?? 5;
    if (!b.total) return { status: "missing", evidence: "No editorial board recorded.", fix: links.profile(c, "board", "Add the editorial board") };
    const ok = b.total >= min && b.withAffiliation === b.total;
    return { status: ok ? "met" : "partly", evidence: `${b.total} board members, ${b.withAffiliation} with affiliations${b.total < min ? `; at least ${min} expected` : ""}.`, fix: ok ? undefined : links.profile(c, "board", "Complete the editorial board") };
  },
  boardInternational: (c, p) => {
    const b = c.ev.board;
    if (!b.total) return { status: "missing", evidence: "No editorial board recorded.", fix: links.profile(c, "board", "Add the editorial board") };
    const share = pct(b.foreign, b.total);
    const countries = b.countries.length;
    return byShare(share, p.min ?? 30, `${b.foreign} of ${b.total} members (${share}%) are based outside ${c.profile.country || "Pakistan"}; ${countries} ${countries === 1 ? "country" : "countries"}${b.known < b.total ? `; ${b.total - b.known} without a country` : ""}.`, links.profile(c, "board", "Add international board members"));
  },
  indexed: (c, p) => {
    const held = c.profile.indexes.filter((i) => p.indexes?.includes(i));
    return held.length ? { status: "met", evidence: `Indexed in ${held.join(", ")}.` } : { status: "missing", evidence: `Not recorded as indexed in ${p.indexes?.join(", ")}.`, fix: links.profile(c, "indexing", "Record current indexing") };
  },
} satisfies Record<string, Check>;
