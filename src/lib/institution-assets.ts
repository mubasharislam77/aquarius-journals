import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getInstitution } from "@/lib/institution";

export async function institutionSealDataUri() {
  const institution = getInstitution();
  if (!institution) return null;
  try {
    const data = await readFile(path.join(process.cwd(), "public", institution.sealOnDark));
    return { institution, uri: `data:image/webp;base64,${data.toString("base64")}` };
  } catch {
    return null;
  }
}
