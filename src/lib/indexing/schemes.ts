import { HJRS, type Scheme } from "@/lib/indexing/criteria";
import { DOAJ, ESCI, SCOPUS } from "@/lib/indexing/criteria-intl";

export const SCHEMES: Scheme[] = [HJRS, SCOPUS, ESCI, DOAJ];
