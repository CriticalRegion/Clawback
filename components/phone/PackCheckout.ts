import type { ApiError, CheckoutResponse } from "@/contracts/api";

export class CheckoutError extends Error {
  constructor(
    message: string,
    /** The API's error code, or null when the request never reached it. */
    readonly code: ApiError["code"] | null,
  ) {
    super(message);
  }
}

/**
 * Opens the (still blank) checkout tab synchronously in the tap, so a phone browser doesn't block it,
 * creates the CREEM checkout, points the tab at it and returns the pack. The caller then goes to /p/[id]/pack.
 * If the tab was blocked, the pack page offers "Open checkout again".
 */
export async function startCheckout(participantId: string, discountCode?: string): Promise<CheckoutResponse> {
  const tab = window.open("", "_blank");
  try {
    let res: Response;
    try {
      res = await fetch("/api/packs/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(discountCode ? { participantId, discountCode } : { participantId }),
      });
    } catch {
      throw new CheckoutError("network", null);
    }
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as ApiError | null;
      throw new CheckoutError(err?.error ?? String(res.status), err?.code ?? null);
    }
    const data = (await res.json()) as CheckoutResponse;
    if (tab && data.checkoutUrl) tab.location.href = data.checkoutUrl;
    else tab?.close();
    return data;
  } catch (e) {
    tab?.close();
    throw e;
  }
}
