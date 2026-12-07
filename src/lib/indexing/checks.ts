import { policyChecks } from "@/lib/indexing/checks-policy";
import { outputChecks } from "@/lib/indexing/checks-output";
import { hjrsChecks } from "@/lib/indexing/checks-hjrs";
import { cannotAssess, type Check } from "@/lib/indexing/checks-util";

export const CHECKS = { ...policyChecks, ...outputChecks, ...hjrsChecks, cannotAssess } satisfies Record<string, Check>;
export type CheckKey = keyof typeof CHECKS;
