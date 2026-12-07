export type OjsVersionName = "3.3" | "3.4" | "3.5";

export type Problem = { severity: "error" | "warning"; message: string; where?: string; code?: "landing" };

export type IntegrationView = {
  ojs: {
    baseUrl: string;
    journalPath: string;
    version: OjsVersionName;
    locale: string;
    sectionRef: string;
    sectionId: number | null;
    authorGroupRef: string;
    authorGroupId: number | null;
    genre: string;
    genreId: number | null;
    uploader: string;
    landingTemplate: string;
    hasToken: boolean;
    tokenError: string;
  };
  crossref: {
    username: string;
    role: string;
    depositorName: string;
    registrant: string;
    email: string;
    testMode: boolean;
    hasPassword: boolean;
    passwordError: string;
  };
  updatedAt: string | null;
};

export type DepositView = {
  id: string;
  batchId: string;
  test: boolean;
  status: "submitted" | "queued" | "completed" | "warning" | "failed" | "error";
  dois: string[];
  message: string;
  counts: { records: number; success: number; warning: number; failure: number };
  diagnostics: { doi: string; status: string; message: string }[];
  createdAt: string;
  checkedAt: string | null;
  userName: string;
};

export type PublicationView = {
  id: string;
  method: "package" | "api";
  ojsVersion: string;
  status: "packaged" | "sent" | "partial" | "failed";
  submissionId: number | null;
  url: string;
  message: string;
  steps: { label: string; ok: boolean; detail: string }[];
  createdAt: string;
  userName: string;
};

export type PublishHistory = { deposits: DepositView[]; publications: PublicationView[] };

export type PublishScope = "article" | "issue";

export type ScopeSummary = {
  scope: PublishScope;
  id: string;
  journalId: string;
  canManage: boolean;
  canPublish: boolean;
  canExport: boolean;
  configured: { ojs: boolean; ojsApi: boolean; crossref: boolean };
  ojsVersion: OjsVersionName;
  testMode: boolean;
  dois: string[];
  resourceUrls: string[];
  crossrefProblems: Problem[];
  ojsProblems: Problem[];
  articleCount: number;
};
