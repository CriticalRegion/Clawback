/** BCP 47 tag for text quoted from an operator's page, so screen readers pick the right voice. */
const FI_OPERATORS = new Set(["dna", "elisa", "telia"]);
const DE_OPERATORS = new Set(["telekom", "o2", "vodafone"]);

export function operatorLang(operatorId: string): "fi" | "de" | undefined {
  if (FI_OPERATORS.has(operatorId)) return "fi";
  if (DE_OPERATORS.has(operatorId)) return "de";
  return undefined;
}

/** Same, from the host of a quoted page ("dna.fi", "telekom.de"). */
export function hostLang(host: string): "fi" | "de" | undefined {
  if (/\.fi$/i.test(host)) return "fi";
  if (/\.de$/i.test(host)) return "de";
  return undefined;
}
