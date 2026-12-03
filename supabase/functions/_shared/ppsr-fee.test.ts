import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyPpsrFee,
  classifyFromUnknownError,
  mergeFeeStatus,
  refundIdempotencyKey,
  refundVinPayment,
  PpsrSearchError
} from "./ppsr-fee.ts";

test("never downgrades charged or unclear to not_charged", () => {
  assert.equal(mergeFeeStatus("charged", "not_charged"), "charged");
  assert.equal(mergeFeeStatus("unclear", "not_charged"), "unclear");
  assert.equal(mergeFeeStatus("not_charged", "unclear"), "unclear");
  assert.equal(mergeFeeStatus("unclear", "charged"), "charged");
  assert.equal(classifyPpsrFee({ requested: false, alreadyFee: "charged" }), "charged");
  assert.equal(classifyPpsrFee({ requested: false, alreadyFee: "unclear" }), "unclear");
});

test("no search request means not_charged", () => {
  assert.equal(classifyPpsrFee({ requested: false, message: "PPSR is down for weekly maintenance" }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: false, message: "PPSR relay is not configured." }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: false, message: "PPSR relay URL is not valid." }), "not_charged");
});

test("relay config errors are not_charged even if requested flag is wrong", () => {
  assert.equal(classifyPpsrFee({ requested: true, message: "PPSR relay is not configured." }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: true, message: "PPSR relay URL is not valid." }), "not_charged");
});

test("auth and contract filter rejects are not_charged when no search number", () => {
  const cases = [
    "FailedAuthentication",
    "Failed Authentication",
    "InvalidSecurity",
    "A UsernameToken was expected",
    "Unauthorized",
    "authentication failed",
    "Access denied",
    "ContractFilter mismatch",
    "The header cannot be processed at the receiver"
  ];
  for (const message of cases) {
    assert.equal(classifyPpsrFee({ requested: true, message }), "not_charged", message);
  }
  assert.equal(classifyPpsrFee({ requested: true, httpStatus: 401, message: "PPSR SearchBySerialNumber failed (401)." }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: true, httpStatus: 403, fault: "Forbidden" }), "not_charged");
});

test("DNS and connection refused before a PPSR accept are not_charged", () => {
  assert.equal(classifyPpsrFee({ requested: true, message: "getaddrinfo ENOTFOUND relay.example" }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: true, message: "connect ECONNREFUSED 127.0.0.1:443" }), "not_charged");
  assert.equal(classifyPpsrFee({ requested: true, message: "Name or service not known" }), "not_charged");
});

test("SearchNumber or SearchExecutedDateTime means charged", () => {
  assert.equal(classifyPpsrFee({ requested: true, message: "timeout", searchNumber: "12345678" }), "charged");
  assert.equal(classifyPpsrFee({ requested: true, searchedAt: "2026-12-03T07:00:00Z" }), "charged");
  assert.equal(classifyPpsrFee({ requested: false, searchNumber: "12345678" }), "charged");
});

test("transaction id without a search number is unclear", () => {
  assert.equal(classifyPpsrFee({ requested: true, transactionId: "tx-1" }), "unclear");
});

test("timeouts, resets, 5xx and generic rejects after a request are unclear", () => {
  const cases: Array<{ message?: string; httpStatus?: number }> = [
    { message: "The operation timed out" },
    { message: "Timeout" },
    { message: "The signal was aborted" },
    { message: "read ECONNRESET" },
    { message: "socket hang up" },
    { message: "network error" },
    { message: "Failed to fetch" },
    { message: "PPSR did not accept that search." },
    { message: "PPSR SearchBySerialNumber failed (502).", httpStatus: 502 },
    { message: "PPSR SearchBySerialNumber failed (503).", httpStatus: 503 },
    { message: "PPSR SearchBySerialNumber failed (504).", httpStatus: 504 },
    { message: "PPSR SearchBySerialNumber failed (408).", httpStatus: 408 },
    { message: "Something unexpected from the register" }
  ];
  for (const item of cases) {
    assert.equal(classifyPpsrFee({ requested: true, ...item }), "unclear", item.message);
  }
});

test("HTTP 200 parse with no search evidence is unclear", () => {
  assert.equal(classifyPpsrFee({ requested: true, message: "Could not parse the PPSR response.", httpStatus: 200 }), "unclear");
});

test("classifyFromUnknownError uses PpsrSearchError fields", () => {
  const err = new PpsrSearchError("PPSR did not accept that search.", {
    requested: true,
    httpStatus: 500,
    fault: ""
  });
  assert.equal(classifyFromUnknownError(err).fee, "unclear");
  const relay = new PpsrSearchError("PPSR relay is not configured.", { requested: false });
  assert.equal(classifyFromUnknownError(relay).fee, "not_charged");
  const billed = new PpsrSearchError("timeout", { requested: true, searchNumber: "99" });
  assert.equal(classifyFromUnknownError(billed).fee, "charged");
});

test("refund uses a stable idempotency key and does not call Stripe twice when already recorded", async () => {
  assert.equal(refundIdempotencyKey("order-1"), "vin-order-refund:order-1");
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return new Response(JSON.stringify({ id: "re_test_1" }), { status: 200 });
  };
  const first = await refundVinPayment({
    stripeKey: "sk_test_mock",
    paymentIntentId: "pi_test_1",
    existingRefundId: "re_existing",
    idempotencyKey: refundIdempotencyKey("order-1"),
    fetchImpl: fetchImpl as unknown as typeof fetch
  });
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.refundId, "re_existing");
    assert.equal(first.already, true);
  }
  assert.equal(calls, 0);
});

test("refund posts payment_intent with the order idempotency key", async () => {
  const calls: Array<{ url: string; key: string; body: string }> = [];
  const fetchImpl = async (url: string | URL, init?: RequestInit) => {
    const headers = new Headers(init && init.headers);
    calls.push({
      url: String(url),
      key: headers.get("Idempotency-Key") || "",
      body: String(init && init.body || "")
    });
    return new Response(JSON.stringify({ id: "re_test_2" }), { status: 200 });
  };
  const result = await refundVinPayment({
    stripeKey: "sk_test_mock",
    paymentIntentId: "pi_test_2",
    idempotencyKey: "vin-order-refund:abc",
    fetchImpl: fetchImpl as unknown as typeof fetch
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.refundId, "re_test_2");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.stripe.com/v1/refunds");
  assert.equal(calls[0].key, "vin-order-refund:abc");
  assert.equal(calls[0].body, "payment_intent=pi_test_2");
});

test("refund looks up the payment intent from a checkout session when needed", async () => {
  const fetchImpl = async (url: string | URL) => {
    if (String(url).includes("/checkout/sessions/")) {
      return new Response(JSON.stringify({ payment_intent: "pi_from_session" }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: "re_from_session" }), { status: 200 });
  };
  const result = await refundVinPayment({
    stripeKey: "sk_test_mock",
    checkoutSessionId: "cs_test_1",
    idempotencyKey: "vin-order-refund:sess",
    fetchImpl: fetchImpl as unknown as typeof fetch
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.refundId, "re_from_session");
    assert.equal(result.paymentIntentId, "pi_from_session");
  }
});

test("refund without a payment intent does not call Stripe and reports missingPayment", async () => {
  let calls = 0;
  const result = await refundVinPayment({
    stripeKey: "sk_test_mock",
    idempotencyKey: "vin-order-refund:none",
    fetchImpl: (async () => {
      calls += 1;
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.missingPayment, true);
  assert.equal(calls, 0);
});

test("Stripe already-refunded is treated as success", async () => {
  const result = await refundVinPayment({
    stripeKey: "sk_test_mock",
    paymentIntentId: "pi_done",
    idempotencyKey: "vin-order-refund:done",
    fetchImpl: (async () => new Response(
      JSON.stringify({ error: { code: "charge_already_refunded", message: "Charge has already been refunded.", charge: "ch_1" } }),
      { status: 400 }
    )) as unknown as typeof fetch
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.already, true);
});
