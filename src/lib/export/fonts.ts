import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Script } from "@/lib/rtl";
import { ARABIC_RANGE } from "@/lib/export/rtl";

const FILES: Record<Exclude<Script, "latin">, { family: string; file: string }> = {
  nastaliq: { family: "Noto Nastaliq Urdu", file: "NotoNastaliqUrdu-arabic.woff2" },
  naskh: { family: "Noto Naskh Arabic", file: "NotoNaskhArabic-arabic.woff2" },
};

const cache = new Map<string, string>();

function fontFace(script: Exclude<Script, "latin">) {
  const hit = cache.get(script);
  if (hit) return hit;
  const { family, file } = FILES[script];
  try {
    const data = readFileSync(path.join(process.cwd(), "src/lib/export/fonts", file)).toString("base64");
    const css = `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:400 700;font-style:normal;font-display:swap;unicode-range:${ARABIC_RANGE}}`;
    cache.set(script, css);
    return css;
  } catch {
    return "";
  }
}

export function galleyFontFaces(scripts: Exclude<Script, "latin">[]) {
  return scripts.map(fontFace).join("\n");
}
