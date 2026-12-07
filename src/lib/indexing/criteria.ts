import type { CheckKey } from "@/lib/indexing/checks";
import type { Params } from "@/lib/indexing/checks-util";

export type Criterion = { id: string; title: string; requirement: string; check: CheckKey; params?: Params; weight: 1 | 2 | 3; official?: boolean };
export type Source = { label: string; url: string };
export type Scheme = { id: "hjrs" | "scopus" | "esci" | "doaj"; name: string; short: string; summary: string; checkedOn: string; sources: Source[]; notes: string[]; criteria: Criterion[] };

export const CHECKED_ON = "2026-12-07";

export const SOURCES = {
  hecPolicy: { label: "HEC Journals and Publications Policy 2024, v2.0 (amended w.e.f. 5 Nov 2025)", url: "https://www.hec.gov.pk/english/services/faculty/journals/Documents/HEC%20Journals%20and%20Publication%20Policy%202024%20v2.0-As%20amended%20wef%2005-11-2025.pdf" },
  hjrs: { label: "HJRS portal (HEC Journals Recognition System)", url: "https://hjrs.hec.gov.pk/" },
  scopus: { label: "Scopus content policy and selection (Elsevier)", url: "https://www.elsevier.com/products/scopus/content/content-policy-and-selection" },
  scopusGuide: { label: "Scopus Content Coverage Guide (March 2023)", url: "https://supportcontent.elsevier.com/Support%20Hub/Scopus/Scopus_ContentCoverage_Guide_WEB.pdf" },
  wos: { label: "Web of Science journal evaluation process and selection criteria (Clarivate)", url: "https://clarivate.com/academia-government/scientific-and-academic-research/research-discovery-and-referencing/web-of-science/web-of-science-core-collection/editorial-selection-process/journal-evaluation-process-selection-criteria/" },
  wosDeck: { label: "Web of Science selection process overview (Clarivate, March 2022)", url: "https://clarivate.com/wp-content/uploads/2022/02/SA_WoSSelectionProcess_March2022.pdf" },
  doaj: { label: "DOAJ guide to applying", url: "https://doaj.org/apply/guide/" },
  doajSeal: { label: "DOAJ: the Seal has been retired (9 April 2025)", url: "https://blog.doaj.org/2025/04/09/our-metadata-changes-are-live-and-the-seal-has-been-retired" },
} satisfies Record<string, Source>;

const PEER_INDEXES = ["Scopus", "Web of Science SCIE", "Web of Science SSCI", "Web of Science AHCI", "Web of Science ESCI", "DOAJ", "PubMed / MEDLINE"];

const HJRS: Scheme = {
  id: "hjrs",
  name: "HEC HJRS recognition",
  short: "HJRS",
  summary: "Local journals are recognised in category Y when they meet HEC’s mandatory criteria. W and X follow from Web of Science and Scopus indexing.",
  checkedOn: CHECKED_ON,
  sources: [SOURCES.hecPolicy, SOURCES.hjrs],
  notes: [
    "Since 1 October 2024 the category comes from indexing: W = Web of Science SCIE/SSCI/AHCI; X = ESCI, or a Pakistani Scopus journal not in Web of Science that also has 25% international authorship, OJS review, no self-institutional or editor papers and international reviewers; Y = other Scopus journals, journals in MEDLINE/PubMed, CNKI or DOAJ (since 5 Nov 2025), and local journals that meet HEC’s mandatory criteria.",
    "A local Y journal must be indexed by an HEC-recognised international indexer within 7 years (5 years if recognised after 1 Oct 2024), or it loses Y status.",
    "The policy sets no minimum share of foreign editorial board members, no DOI requirement and no similarity-index percentage. Aquarius shows those as good practice only.",
    "The HJRS FAQ page (hjrs.hec.gov.pk) was unavailable when we checked, so these rules come from the HEC policy document.",
  ],
  criteria: [
    { id: "hjrs-issn", title: "ISSN, title and URL", requirement: "Verified ISSN registered for this title, with the journal URL.", check: "issn", weight: 3 },
    { id: "hjrs-owner", title: "Eligible owner", requirement: "Owned by a university/HEI, a registered research institution, or a non-profit society registered with SECP or the Registrar of Societies.", check: "publisherEligible", weight: 2 },
    { id: "hjrs-website", title: "Website and archive", requirement: "A working website with online access to current and past issues, and clearly stated aims and scope.", check: "website", weight: 2 },
    { id: "hjrs-access", title: "Content access", requirement: "Full content is accessible online.", check: "onlineAccess", weight: 2 },
    { id: "hjrs-contact", title: "Contact details", requirement: "Editorial contact details on the website.", check: "contact", weight: 1 },
    { id: "hjrs-policy", title: "Defined policy document", requirement: "Published author guidelines, submission process, fees and funding sources.", check: "guidelines", weight: 2 },
    { id: "hjrs-review-policy", title: "Peer-review policy", requirement: "A published peer-review policy.", check: "peerReview", weight: 3 },
    { id: "hjrs-reviewers", title: "Two reviewer reports", requirement: "At least two reviewer reports for every article.", check: "reviewers", params: { min: 2 }, weight: 3 },
    { id: "hjrs-ojs", title: "Online review system", requirement: "Online submission and review (OJS, ScholarOne or similar) is encouraged; required for the X route.", check: "submissionSystem", weight: 1 },
    { id: "hjrs-english", title: "English titles and abstracts", requirement: "Every article has an English title and abstract.", check: "englishAbstract", params: { min: 100 }, weight: 2 },
    { id: "hjrs-regularity", title: "Regularity and timeliness", requirement: "Issues appear on the declared schedule.", check: "regularity", params: { years: 2 }, weight: 3 },
    { id: "hjrs-issue-size", title: "5 to 30 articles per issue", requirement: "At least 5 articles in each issue of the previous calendar year, and never more than 30.", check: "issueSize", params: { min: 5, max: 30 }, weight: 3 },
    { id: "hjrs-self", title: "Self-institutional papers ≤ 20%", requirement: "No more than 20% of papers from the owning institution.", check: "inHouse", params: { max: 20 }, weight: 3 },
    { id: "hjrs-one-per-author", title: "One article per author per issue", requirement: "An author appears on at most one article in an issue, in any position.", check: "oneArticlePerAuthor", weight: 2 },
    { id: "hjrs-editors", title: "No papers by editors", requirement: "No papers by the editor or board members (limited exceptions for regional-language and National Strategic journals).", check: "editorPapers", params: { max: 0 }, weight: 3 },
    { id: "hjrs-boards", title: "Editorial and advisory boards", requirement: "An editorial board and a separate advisory board whose members hold a PhD in the field (FCPS/FRCS/MCPS for medical journals).", check: "boards", weight: 2 },
    { id: "hjrs-ethics", title: "Ethics statements", requirement: "Publication-ethics statements on the website (judged by the HEC committee).", check: "ethics", weight: 2 },
    { id: "hjrs-similarity", title: "Similarity reports kept", requirement: "Editors keep similarity-index reports, review records and board consents for inspection.", check: "plagiarism", weight: 2 },
    { id: "hjrs-roman", title: "Bibliographic information in Roman script", requirement: "References and bibliographic data in Roman script (judged by the HEC committee).", check: "romanRefs", params: { min: 100 }, weight: 1 },
    { id: "hjrs-affiliations", title: "Author affiliation details", requirement: "Every author has a full affiliation (judged by the HEC committee).", check: "affiliations", weight: 1 },
    { id: "hjrs-citations", title: "Appropriate citations", requirement: "Articles cite the relevant literature (judged by the HEC committee).", check: "references", weight: 1 },
    { id: "hjrs-indexing", title: "International indexing on the way", requirement: "Indexed by an HEC-recognised indexer (Scopus, Web of Science, DOAJ, PubMed…) within 7 years, or 5 years for journals recognised after 1 Oct 2024.", check: "indexed", params: { indexes: PEER_INDEXES }, weight: 2 },
    { id: "hjrs-quality", title: "Expert committee review", requirement: "Scholarly content, quality of review, clarity of language and validity of statements are judged by HEC’s expert committee.", check: "cannotAssess", params: { note: "Judged by the HEC expert committee; Aquarius can’t score it." }, weight: 2 },
    { id: "hjrs-cabells", title: "Not on the Cabells predatory list", requirement: "Journals listed in Cabells Predatory Reports are not recognised (since 5 Nov 2025).", check: "cannotAssess", params: { note: "Cabells is a subscription database, so Aquarius can’t check it." }, weight: 1 },
  ],
};

export { HJRS };
