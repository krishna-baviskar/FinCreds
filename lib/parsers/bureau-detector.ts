import { bureaus } from "../domain/credit";
export const codes = ["TC", "EX", "EQ", "HM", "GN"];
export function detect(lines: string[]) {
  const candidates = bureaus.flatMap((b, i) => {
    const evidence = [
      b + " | Credit summary",
      "FC1 / " + codes[i] + " / Portfolio",
    ].filter((x) => lines.includes(x));
    return evidence.length ? [{ bureau: b, evidence }] : [];
  });
  const structure =
    lines.includes("Report") && lines.some((l) => /^Account [A-Z]$/.test(l));
  const known =
    candidates.length === 1 && candidates[0].evidence.length === 2 && structure;
  return {
    bureau: known ? candidates[0].bureau : null,
    evidence: known ? candidates[0].evidence : [],
    confidence: known ? "high" : "unknown",
    candidates,
    format:
      structure &&
      lines.some((l) => codes.some((c) => l === "FC1 / " + c + " / Portfolio"))
        ? "FC1"
        : null,
  };
}
