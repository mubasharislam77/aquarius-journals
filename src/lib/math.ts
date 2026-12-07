import temml from "temml";

export function latexToMathml(latex: string, display: boolean): { mathml: string; error: string } {
  try {
    const mathml = temml.renderToString(latex, { displayMode: display, throwOnError: true, trust: false, xml: true, annotate: true });
    return { mathml, error: "" };
  } catch (error) {
    return { mathml: "", error: error instanceof Error ? error.message.replace(/^Temml parse error:\s*/i, "") : "Invalid LaTeX" };
  }
}

export function stripMathAttributes(mathml: string) {
  return mathml.replace(/\s(class|style|xmlns:\w+)="[^"]*"/g, "");
}
