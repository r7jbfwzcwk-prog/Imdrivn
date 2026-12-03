// PPSR prepaid-fee classification and idempotent Stripe refunds for VIN orders.
// Auto-refund is allowed only when we can prove the SearchBySerialNumber
// request was never accepted or billed. If that is unclear, treat as charged.
export type PpsrFeeStatus = "not_charged" | "charged" | "unclear";

export class PpsrSearchError extends Error {
  requested: boolean;
  httpStatus?: number;
  fault?: string;
  searchNumber?: string;
  transactionId?: string;
  searchedAt?: string;
  constructor(
    message: string,
    fields: {
      requested: boolean;
      httpStatus?: number;
      fault?: string;
      searchNumber?: string;
      transactionId?: string;
      searchedAt?: string;
    }
  ) {
    super(message);
    this.name = "PpsrSearchError";
    this.requested = fields.requested;
    this.httpStatus = fields.httpStatus;
    this.fault = fields.fault;
    this.searchNumber = fields.searchNumber;
    this.transactionId = fields.transactionId;
    this.searchedAt = fields.searchedAt;
  }
}

// Proven pre-acceptance failures. Keep this an allowlist; anything else is unclear.
const NOT_CHARGED_PATTERNS: RegExp[] = [
  /ppsr relay is not configured/i,
  /ppsr relay url is not valid/i,
  /failedauthentication/i,
  /failed authentication/i,
  /invalidsecurity/i,
  /invalid security/i,
  /usernametoken/i,
  /unauthorized/i,
  /authentication failed/i,
  /access denied/i,
  /contractfilter/i,
  /cannot be processed at the receiver/i,
  /enotfound/i,
  /econnrefused/i,
  /getaddrinfo/i,
  /name or service not known/i,
  /nodename nor servname provided/i
];

const FEE_RANK: Record<PpsrFeeStatus, number> = {
  not_charged: 0,
  unclear: 1,
  charged: 2
};

export function mergeFeeStatus(prev: PpsrFeeStatus | null | undefined, next: PpsrFeeStatus): PpsrFeeStatus {
  if (!prev) return next;
  return FEE_RANK[prev] >= FEE_RANK[next] ? prev : next;
}

export function classifyPpsrFee(input: {
  requested: boolean;
  message?: string | null;
  httpStatus?: number | null;
  fault?: string | null;
  searchNumber?: string | null;
  transactionId?: string | null;
  searchedAt?: string | null;
  alreadyFee?: PpsrFeeStatus | null;
}): PpsrFeeStatus {
  const already = input.alreadyFee || null;
  if (already === "charged" || already === "unclear") return already;
  const searchNumber = String(input.searchNumber || "").trim();
  const searchedAt = String(input.searchedAt || "").trim();
  if (searchNumber || searchedAt) return "charged";
  const transactionId = String(input.transactionId || "").trim();
  if (transactionId) return "unclear";
  if (!input.requested) return "not_charged";
  const hay = [input.message, input.fault].filter(Boolean).join(" ");
  if (input.httpStatus === 401 || input.httpStatus === 403) return "not_charged";
  if (NOT_CHARGED_PATTERNS.some((re) => re.test(hay))) return "not_charged";
  return "unclear";
}

export function classifyFromUnknownError(
  err: unknown,
  alreadyFee?: PpsrFeeStatus | null
): { fee: PpsrFeeStatus; message: string; requested: boolean } {
  if (err instanceof PpsrSearchError) {
    return {
      fee: classifyPpsrFee({
        requested: err.requested,
        message: err.message,
        httpStatus: err.httpStatus,
        fault: err.fault,
        searchNumber: err.searchNumber,
        transactionId: err.transactionId,
        searchedAt: err.searchedAt,
        alreadyFee
      }),
      message: err.message,
      requested: err.requested
    };
  }
  const message = err instanceof Error ? err.message : "The PPSR search failed.";
  return {
    fee: classifyPpsrFee({ requested: true, message, alreadyFee }),
    message,
    requested: true
  };
}

export const REFUND_KEY_PREFIX = "vin-order-refund:";

export function refundIdempotencyKey(orderId: string) {
  return REFUND_KEY_PREFIX + orderId;
}

export type RefundResult =
  | { ok: true; refundId: string; paymentIntentId?: string; already?: boolean }
  | { ok: false; error: string; missingPayment?: boolean };

export async function refundVinPayment(opts: {
  stripeKey: string;
  paymentIntentId?: string | null;
  checkoutSessionId?: string | null;
  existingRefundId?: string | null;
  idempotencyKey: string;
  fetchImpl?: typeof fetch;
}): Promise<RefundResult> {
  if (opts.existingRefundId) {
    return { ok: true, refundId: opts.existingRefundId, already: true };
  }
  if (!opts.stripeKey) return { ok: false, error: "Stripe is not configured." };
  const fetchImpl = opts.fetchImpl || fetch;
  let paymentIntentId = String(opts.paymentIntentId || "").trim();
  if (!paymentIntentId && opts.checkoutSessionId) {
    const sessionRes = await fetchImpl(
      "https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(String(opts.checkoutSessionId)),
      { headers: { Authorization: "Bearer " + opts.stripeKey } }
    );
    const session = await sessionRes.json();
    paymentIntentId = typeof session.payment_intent === "string"
      ? session.payment_intent
      : String(session.payment_intent && session.payment_intent.id || "");
  }
  if (!paymentIntentId) {
    return { ok: false, error: "No Stripe payment intent on this order.", missingPayment: true };
  }
  const res = await fetchImpl("https://api.stripe.com/v1/refunds", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + opts.stripeKey,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": opts.idempotencyKey
    },
    body: new URLSearchParams({ payment_intent: paymentIntentId }).toString()
  });
  const data = await res.json();
  if (res.ok && data.id) {
    return { ok: true, refundId: String(data.id), paymentIntentId };
  }
  const code = String(data.error && data.error.code || "");
  const msg = String(data.error && data.error.message || "");
  if (res.status === 400 && /already been refunded|charge_already_refunded/i.test(code + " " + msg)) {
    return { ok: true, refundId: String(data.error && data.error.charge || "already_refunded"), paymentIntentId, already: true };
  }
  return { ok: false, error: msg || "Stripe refused that refund." };
}
