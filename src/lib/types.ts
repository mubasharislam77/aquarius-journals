export const BLOCK_ROLES = [
  "title",
  "author",
  "affiliation",
  "abstract",
  "keywords",
  "heading",
  "paragraph",
  "list",
  "table",
  "image",
  "caption",
  "equation",
  "declaration",
  "reference",
  "ignore",
] as const;
export type BlockRole = (typeof BLOCK_ROLES)[number];

export const BODY_ROLES = ["heading", "paragraph", "list", "table", "image", "caption", "equation"] as const;
export type BodyRole = (typeof BODY_ROLES)[number];

export type Block = {
  id: string;
  role: BlockRole;
  level: number;
  html: string;
  text: string;
  assetId?: string;
  kind?: string;
};

export type Equation = { id: string; mathml: string; latex: string; display: boolean };
export type Footnote = { id: string; html: string };

export type BodyBlock = Omit<Block, "role"> & { role: BodyRole };

export const CREDIT_ROLES = [
  "Conceptualization",
  "Data curation",
  "Formal analysis",
  "Funding acquisition",
  "Investigation",
  "Methodology",
  "Project administration",
  "Resources",
  "Software",
  "Supervision",
  "Validation",
  "Visualization",
  "Writing – original draft",
  "Writing – review & editing",
] as const;

export type Author = {
  id: string;
  given: string;
  surname: string;
  email: string;
  orcid: string;
  affiliation: string;
  corresponding: boolean;
  credit: string[];
};

export type Reference = {
  id: string;
  raw: string;
  authors: string[];
  year: string;
  title: string;
  source: string;
  volume: string;
  issue: string;
  pages: string;
  doi: string;
  url: string;
};

export const CITATION_STYLES = {
  apa: "APA 7th",
  ama: "AMA 11th",
  ieee: "IEEE",
  chicago: "Chicago author-date",
  "chicago-notes": "Chicago notes-bibliography",
  vancouver: "Vancouver",
  harvard: "Harvard",
} as const;
export type CitationStyle = keyof typeof CITATION_STYLES;

export const ARTICLE_TYPES = {
  "research-article": "Research article",
  "review-article": "Review article",
  "case-report": "Case report",
  editorial: "Editorial",
  letter: "Letter",
  "brief-report": "Brief report",
} as const;
export type ArticleType = keyof typeof ARTICLE_TYPES;

export const ARTICLE_STATUSES = {
  draft: "Draft",
  production: "In production",
  copyediting: "Copyediting",
  layout: "Layout",
  ready: "Ready to publish",
  published: "Published",
} as const;
export type ArticleStatus = keyof typeof ARTICLE_STATUSES;

export const MEMBER_ROLES = {
  owner: "Managing editor",
  editor: "Editor",
  copyeditor: "Copyeditor",
  layout: "Layout editor",
  viewer: "Viewer",
} as const;
export type MemberRole = keyof typeof MEMBER_ROLES;


export type Declarations = {
  contributions: string;
  conflicts: string;
  funding: string;
  dataAvailability: string;
  ethics: string;
  consent: string;
  aiDisclosure: string;
  acknowledgements: string;
};

export type Translation = { language: string; title: string; abstract: string; keywords: string[] };

export type ArticleDTO = {
  id: string;
  journalId: string;
  status: ArticleStatus;
  assigneeId: string | null;
  dueDate: string | null;
  title: string;
  subtitle: string;
  abstract: string;
  keywords: string[];
  translation: Translation;
  articleType: ArticleType;
  language: string;
  doi: string;
  volume: string;
  issue: string;
  fpage: string;
  lpage: string;
  elocationId: string;
  received: string;
  accepted: string;
  published: string;
  license: string;
  authors: Author[];
  declarations: Declarations;
  blocks: Block[];
  body: BodyBlock[];
  equations: Equation[];
  footnotes: Footnote[];
  references: Reference[];
  importWarnings: string[];
  xmlSource: { enabled: boolean; xml: string; editedAt: string | null };
  sourceName: string;
  importedAt: string | null;
  updatedAt: string;
};

export const REF_DISPLAY = {
  structured: "Structured references",
  fallback: "Structured + list in the text (OJS Lens fallback)",
  original: "Original text only",
} as const;
export type RefDisplay = keyof typeof REF_DISPLAY;

export const GALLEY_TEMPLATES = {
  scholarly: "Scholarly",
  classic: "Classic",
} as const;
export type GalleyTemplate = keyof typeof GALLEY_TEMPLATES;

export const DECLARATION_KINDS = [
  "contributions",
  "conflicts",
  "funding",
  "dataAvailability",
  "ethics",
  "consent",
  "aiDisclosure",
  "acknowledgements",
] as const;
export type DeclarationKind = (typeof DECLARATION_KINDS)[number];
export const DECLARATION_LABELS: Record<DeclarationKind, string> = {
  contributions: "Author contributions",
  conflicts: "Conflict of interest",
  funding: "Funding",
  dataAvailability: "Data availability",
  ethics: "Ethics approval",
  consent: "Informed consent",
  aiDisclosure: "Use of generative AI",
  acknowledgements: "Acknowledgements",
};

export type SupplementDTO = { id: string; name: string; label: string; caption: string; contentType: string; size: number; createdAt: string };

export type IssueArticle = { articleId: string; pages: number };
export type IssueDTO = {
  id: string;
  journalId: string;
  title: string;
  volume: string;
  issue: string;
  year: string;
  published: string;
  startPage: number;
  numbering: "pages" | "elocation";
  elocationPrefix: string;
  status: "planning" | "published";
  articles: IssueArticle[];
  updatedAt: string;
};

export type JournalDTO = {
  id: string;
  name: string;
  abbreviation: string;
  publisher: string;
  issnPrint: string;
  issnOnline: string;
  doiPrefix: string;
  citationStyle: CitationStyle;
  license: string;
  language: string;
  accent: string;
  homepage: string;
  refDisplay: RefDisplay;
  template: GalleyTemplate;
  crossmark: boolean;
  hasLogo: boolean;
  logoVersion: string;
  role: MemberRole;
};

export type MemberDTO = { id: string; name: string; email: string; role: MemberRole };
export type InviteDTO = { id: string; email: string; role: MemberRole; createdAt: string; expiresAt: string; invitedBy: string };
export type ActivityDTO = { id: string; kind: string; actor: string; articleId: string | null; articleTitle: string; data: Record<string, string>; createdAt: string };
export type CommentDTO = { id: string; authorId: string; author: string; body: string; mentions: string[]; createdAt: string };
