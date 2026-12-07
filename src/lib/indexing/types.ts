export const FREQUENCIES = {
  annual: { label: "Annual", perYear: 1 },
  biannual: { label: "Biannual (2 issues a year)", perYear: 2 },
  triannual: { label: "Triannual (3 issues a year)", perYear: 3 },
  quarterly: { label: "Quarterly (4 issues a year)", perYear: 4 },
  bimonthly: { label: "Bimonthly (6 issues a year)", perYear: 6 },
  monthly: { label: "Monthly (12 issues a year)", perYear: 12 },
  continuous: { label: "Continuous publication", perYear: 0 },
} as const;
export type Frequency = keyof typeof FREQUENCIES;

export const PEER_REVIEW_TYPES = {
  "double-blind": "Double-blind (anonymous authors and reviewers)",
  "single-blind": "Single-blind (anonymous reviewers)",
  open: "Open peer review",
  editorial: "Editorial review only",
} as const;
export type PeerReviewType = keyof typeof PEER_REVIEW_TYPES;

export const ACCESS_MODELS = {
  full: "Full open access, no embargo",
  delayed: "Open access after an embargo",
  hybrid: "Hybrid (some articles open)",
  subscription: "Subscription only",
} as const;
export type AccessModel = keyof typeof ACCESS_MODELS;

export const PUBLISHER_TYPES = {
  university: "University or HEI (or its department)",
  institute: "Registered research institution or think tank",
  society: "Non-profit society registered with SECP or the Registrar of Societies",
  commercial: "Commercial publisher",
  other: "Other",
} as const;
export type PublisherType = keyof typeof PUBLISHER_TYPES;

export const SUBMISSION_SYSTEMS = ["OJS", "ScholarOne", "Editorial Manager", "Janeway", "Email only"] as const;

export const BOARD_ROLES = ["Editor-in-Chief", "Managing Editor", "Associate Editor", "Section Editor", "Editorial Board Member", "Advisory Board Member"] as const;

export const ARCHIVING_SERVICES = ["PKP PN", "LOCKSS", "CLOCKSS", "Portico", "Internet Archive", "National library deposit", "Institutional repository"] as const;

export const INDEXES = ["Scopus", "Web of Science SCIE", "Web of Science SSCI", "Web of Science AHCI", "Web of Science ESCI", "DOAJ", "PubMed / MEDLINE", "EBSCO", "ProQuest", "Google Scholar", "Crossref"] as const;

export const HJRS_CATEGORIES = ["", "W", "X", "Y"] as const;
export type HjrsCategory = (typeof HJRS_CATEGORIES)[number];

export type BoardMember = { id: string; name: string; role: string; affiliation: string; country: string; orcid: string; email: string };

export type JournalProfile = {
  launchYear: string;
  frequency: Frequency | "";
  country: string;
  institution: string;
  institutionAliases: string;
  publisherType: PublisherType | "";
  subjects: string;
  contactEmail: string;
  contactAddress: string;
  aimsScopeUrl: string;
  boardUrl: string;
  authorGuidelinesUrl: string;
  peerReviewType: PeerReviewType | "";
  peerReviewUrl: string;
  foreignReviewers: boolean;
  reviewersPerArticle: string;
  submissionSystem: string;
  reviewWeeks: string;
  accessModel: AccessModel | "";
  openAccessUrl: string;
  authorsRetainCopyright: boolean;
  copyrightUrl: string;
  apcCharged: boolean;
  apcAmount: string;
  apcUrl: string;
  waiverPolicy: boolean;
  plagiarismTool: string;
  similarityLimit: string;
  plagiarismUrl: string;
  ethicsUrl: string;
  copeMember: boolean;
  correctionsUrl: string;
  archiving: string[];
  archivingUrl: string;
  hjrsCategory: HjrsCategory;
  indexes: string[];
  board: BoardMember[];
  updatedAt: string;
};

export const EMPTY_PROFILE: JournalProfile = {
  launchYear: "",
  frequency: "",
  country: "Pakistan",
  institution: "",
  institutionAliases: "",
  publisherType: "",
  subjects: "",
  contactEmail: "",
  contactAddress: "",
  aimsScopeUrl: "",
  boardUrl: "",
  authorGuidelinesUrl: "",
  peerReviewType: "",
  peerReviewUrl: "",
  foreignReviewers: false,
  reviewersPerArticle: "",
  submissionSystem: "",
  reviewWeeks: "",
  accessModel: "",
  openAccessUrl: "",
  authorsRetainCopyright: false,
  copyrightUrl: "",
  apcCharged: false,
  apcAmount: "",
  apcUrl: "",
  waiverPolicy: false,
  plagiarismTool: "",
  similarityLimit: "",
  plagiarismUrl: "",
  ethicsUrl: "",
  copeMember: false,
  correctionsUrl: "",
  archiving: [],
  archivingUrl: "",
  hjrsCategory: "",
  indexes: [],
  board: [],
  updatedAt: "",
};

export type Status = "met" | "partly" | "missing" | "unknown";

export type FixLink = { label: string; href: string };

export type Assessment = { status: Status; evidence: string; fix?: FixLink };

export type CriterionResult = {
  id: string;
  title: string;
  requirement: string;
  weight: number;
  official: boolean;
  status: Status;
  evidence: string;
  fix?: FixLink;
};

export type SchemeResult = {
  id: string;
  name: string;
  short: string;
  score: number;
  assessed: number;
  met: number;
  total: number;
  summary: string;
  sources: { label: string; url: string }[];
  notes: string[];
  checkedOn: string;
  criteria: CriterionResult[];
};

export type FixItem = { key: string; title: string; impact: number; schemes: string[]; status: Status; fix: FixLink; evidence: string };
