export type Institution = {
  name: string;
  shortName: string;
  city: string;
  website: string;
  seal: string;
  sealOnDark: string;
  mark: string;
  sealPng: string;
};

const INSTITUTIONS: Record<string, Institution> = {
  umt: {
    name: "University of Management and Technology",
    shortName: "UMT",
    city: "Lahore",
    website: "https://www.umt.edu.pk",
    seal: "/institution/umt-seal.webp",
    sealOnDark: "/institution/umt-seal-on-dark.webp",
    mark: "/institution/umt-mark.webp",
    sealPng: "/institution/umt-seal.png",
  },
};

export function getInstitution(): Institution | null {
  return INSTITUTIONS[(process.env.INSTITUTION ?? "").trim().toLowerCase()] ?? null;
}
