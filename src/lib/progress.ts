export type ProgressInput = {
  blocks: number;
  body: number;
  words: number;
  title: string;
  abstract: string;
  keywords: number;
  authors: number;
  authorsComplete: number;
  references: number;
  conflicts: string;
  funding: string;
};

export const TRACKED_STEPS = ["import", "review", "details", "authors", "manuscript", "references", "declarations"] as const;
export type TrackedStep = (typeof TRACKED_STEPS)[number];

export function stepsDone(p: ProgressInput): Record<TrackedStep, boolean> {
  return {
    import: p.blocks > 0 || p.body > 0,
    review: p.body > 0,
    details: !!p.title.trim() && p.abstract.trim().split(/\s+/).length >= 30 && p.keywords >= 3,
    authors: p.authors > 0 && p.authorsComplete === p.authors,
    manuscript: p.words >= 300,
    references: p.references > 0,
    declarations: !!p.conflicts.trim() && !!p.funding.trim(),
  };
}

export function progressPercent(p: ProgressInput) {
  const done = Object.values(stepsDone(p)).filter(Boolean).length;
  return Math.round((done / TRACKED_STEPS.length) * 100);
}

export const PROGRESS_PROJECTION = {
  title: 1,
  status: 1,
  assigneeId: 1,
  dueDate: 1,
  journalId: 1,
  updatedAt: 1,
  articleType: 1,
  volume: 1,
  issue: 1,
  fpage: 1,
  lpage: 1,
  elocationId: 1,
  published: 1,
  sourceName: 1,
  abstract: 1,
  "declarations.conflicts": 1,
  "declarations.funding": 1,
  authorNames: { $map: { input: "$authors", as: "a", in: { $trim: { input: { $concat: [{ $ifNull: ["$$a.given", ""] }, " ", { $ifNull: ["$$a.surname", ""] }] } } } } },
  blocks: { $size: { $ifNull: ["$blocks", []] } },
  body: { $size: { $ifNull: ["$body", []] } },
  words: {
    $sum: {
      $map: {
        input: { $ifNull: ["$body", []] },
        as: "b",
        in: { $size: { $split: [{ $trim: { input: { $ifNull: ["$$b.text", ""] } } }, " "] } },
      },
    },
  },
  keywords: { $size: { $ifNull: ["$keywords", []] } },
  authors: { $size: { $ifNull: ["$authors", []] } },
  authorsComplete: {
    $size: {
      $filter: { input: { $ifNull: ["$authors", []] }, as: "a", cond: { $and: [{ $gt: [{ $strLenCP: { $ifNull: ["$$a.surname", ""] } }, 0] }, { $gt: [{ $strLenCP: { $ifNull: ["$$a.affiliation", ""] } }, 0] }] } },
    },
  },
  references: { $size: { $ifNull: ["$references", []] } },
} as const;
