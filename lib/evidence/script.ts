// The message the customer sends their operator, built only from the sources that prove the gap.
import type { Gap, OperatorId, PlanKey, PriceSource } from "@/contracts/types";
import { getSources } from "@/lib/evidence";
import { priceDate } from "@/lib/evidence/dates";

// Contact pages found with Keenable on 3 Dec. No operator e-mail address is published there, so none is invented.
const OPERATORS: Record<OperatorId, { name: string; contactUrl: string }> = {
  dna: { name: "DNA", contactUrl: "https://www.dna.fi/tuki/yhteystiedot/asiakaspalvelu" },
  elisa: { name: "Elisa", contactUrl: "https://elisa.fi/asiakaspalvelu/" },
  telia: { name: "Telia", contactUrl: "https://www.telia.fi/asiakastuki" },
  telekom: { name: "Telekom", contactUrl: "https://www.telekom.de/kontakt" },
  vodafone: { name: "Vodafone", contactUrl: "https://www.vodafone.de/hilfe/kontakt-mobilfunk.html" },
  o2: { name: "O2", contactUrl: "https://www.o2online.de/kontakt/" },
};

/** The operator's contact page (no e-mail is published, none invented). Used by the pack's fallback script too. */
export const operatorContactUrl = (id: OperatorId): string => OPERATORS[id].contactUrl;

const euro = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const date = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "date not stated"
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Helsinki" });
};
/** "published 29 Nov 2026, read 3 Dec 2026"; the operator's own page edited in place says only when we read it
 *  (its old page date means nothing to the operator); an undated page says so instead of crashing. */
const when = (s: PriceSource): string => {
  const pd = priceDate(s);
  if (pd.read) return `read ${date(s.fetchedAt)}`;
  return `${pd.iso ? `published ${date(pd.iso)}` : "date not stated"}, read ${date(s.fetchedAt)}`;
};
const cite = (s: PriceSource) => `- ${s.host}${s.isOperatorOwn ? " (your own page)" : ""}, ${when(s)}: ${s.url}`;

// Finnish for Finnish operators: their customer service answers in Finnish first.
const euroFi = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €/kk`;
const dateFi = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "päiväys puuttuu" : d.toLocaleDateString("fi-FI", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/Helsinki" });
};
const whenFi = (s: PriceSource): string => {
  const pd = priceDate(s);
  if (pd.read) return `luettu ${dateFi(s.fetchedAt)}`;
  return `${pd.iso ? `julkaistu ${dateFi(pd.iso)}` : "julkaisupäivä puuttuu"}, luettu ${dateFi(s.fetchedAt)}`;
};
/** "Huoleton Plus 5G 400M -liittymä"; Elisa's names already end in "Liittymäturva", so they stand alone. */
const planFi = (name: string | null) => (!name ? "liittymä" : /liittymä/i.test(name) ? name : `${name} -liittymä`);
const citeFi = (s: PriceSource) => `- ${s.host}${s.isOperatorOwn ? " (oma sivunne)" : ""}, ${whenFi(s)}: ${s.url}`;

export async function buildScript(planKey: PlanKey, gap: Gap): Promise<{ script: string; scriptLocal?: string; mailto: string }> {
  if (!gap.proven || gap.monthlyGapCents === 0) throw new Error(`no proven gap for ${planKey}`);
  const sources = (await getSources(planKey)).filter((s) => gap.sourceIds.includes(s.id));
  const op = OPERATORS[sources[0].operatorId];
  const plan = sources[0].terms.planName;
  // What new customers pay after the campaign, from the operator's own page if it says: we ask for the same months.
  const after = (sources.find((s) => s.isOperatorOwn) ?? sources[0]).terms.priceAfterCents;
  const script = [
    `Hello ${op.name},`,
    "",
    `I'm on ${plan} and pay ${euro(gap.youPayCents)} a month. You sell the same plan to new customers for ${euro(gap.newCustomerPriceCents)} a month for ${gap.months} months${after ? ` (then ${euro(after)})` : ""}:`,
    ...sources.map(cite),
    "",
    `Please give me the same ${gap.months}-month price on my plan. Thank you.`,
  ].join("\n");
  const scriptLocal = planKey.startsWith("FI:")
    ? [
        `Hei ${op.name},`,
        "",
        `Minulla on ${planFi(plan)}, josta maksan ${euroFi(gap.youPayCents)}. Tarjoatte samaa liittymää uusille asiakkaille hintaan ${euroFi(gap.newCustomerPriceCents)} ${gap.months} kuukauden ajan${after ? ` (sen jälkeen ${euroFi(after)})` : ""}:`,
        ...sources.map(citeFi),
        "",
        `Pyydän samaa hintaa myös omaan liittymääni ${gap.months} kuukauden ajaksi. Kiitos!`,
      ].join("\n")
    : undefined;
  return { script, scriptLocal, mailto: op.contactUrl };
}
