// The demo offer text, shared by the phone (PackView fills it in) and the offer route (forces the "(demo offer)" label
// when a body's text equals it, whatever body.demo says).
import type { Participant } from "@/contracts/types";

/** The demo offer, written by the Clawback team in the operator's words: the participant's plan at the proven
 *  new-customer price ("DNA: Voimme tarjota liittymällesi Huoleton Plus 5G 400M hinnan 34,99 €/kk 12 kuukauden ajaksi."). */
export function demoOfferText(p: Pick<Participant, "planKey" | "gap">, planName: string, operatorName: string): string {
  const price = (p.gap.newCustomerPriceCents / 100).toFixed(2).replace(".", ",");
  const months = p.gap.months || 12;
  if (p.planKey.startsWith("FI:")) return `${operatorName}: Voimme tarjota liittymällesi ${planName} hinnan ${price} €/kk ${months} kuukauden ajaksi.`;
  if (p.planKey.startsWith("DE:")) return `${operatorName}: Wir bieten Ihnen ${planName} für ${price} €/Monat für ${months} Monate an.`;
  return `${operatorName}: We can offer you ${planName} for €${price.replace(",", ".")}/month for ${months} months.`;
}

export const DEMO_LABEL_SUFFIX = " (demo offer)";
