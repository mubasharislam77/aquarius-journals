import { isRtl, scriptFor } from "@/lib/rtl";
import { naskh, nastaliq } from "@/components/article/rtl/fonts";
import styles from "@/components/article/rtl/rtl.module.css";

export function langClass(lang: string) {
  const script = scriptFor(lang);
  if (script === "latin") return "";
  return [script === "nastaliq" ? nastaliq.variable : naskh.variable, styles[script], styles.script, isRtl(lang) ? styles.rtl : ""].filter(Boolean).join(" ");
}

export function langScope(lang: string) {
  return { lang: lang || undefined, className: langClass(lang) };
}
