// PPSR serial search (VIN) via the approved relay (Production by default since 27 Nov 2026).
// The relay swaps {{PPSR_USERNAME}} / {{PPSR_PASSWORD}} for the real login.
// Required env: PPSR_RELAY_URL (relay origin, any path is ignored), RELAY_SECRET.
// Optional env: PPSR_MODE = "production" (default) or "discovery" (rollback / testing).
// After a successful search the official PPSR search certificate PDF is requested (no fee) and
// emailed with public.send_vin_certificate_email (customer + IM DRIVN admin inbox).
// The certificate step runs in the background (EdgeRuntime.waitUntil) so the report and Stripe webhook return fast.
// Body extras: { waitCertificate: true } waits for it. Service role only: { mode: "discovery" } for tests,
// { certificateOnly: true } to retry the certificate on a complete order (no new search, no fee).
// Refuses to start a search (and will not charge, for new admin tests) while PPSR is down or in the published weekly window.
// Paid orders that fail mid-search because of an outage are marked status=outage for retry only if the PPSR prepaid balance was not billed. Automatic Stripe refunds run only when that fee is proven not charged. If the fee is charged or unclear, the order is marked needs_review.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { MAX_OUTAGE_RETRIES, OUTAGE_MESSAGE, isOutageError, readPpsrStatus } from "../_shared/ppsr-status.ts";
import { VIN_TERMS_VERSION, recordVinTermsAcceptance, vinTermsCheck } from "../_shared/vin-terms.ts";
import {
  classifyFromUnknownError,
  mergeFeeStatus,
  refundIdempotencyKey,
  refundVinPayment,
  PpsrSearchError,
  type PpsrFeeStatus
} from "../_shared/ppsr-fee.ts";

const SEARCH_SUFFIX = "/2022/11/CollateralRegistrationSearch.svc/soap11";
const SOAP_ACTION = "http://schemas.ppsr.gov.au/2022/11/services/CollateralRegistrationSearchService2022/SearchBySerialNumber";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const admin = createClient(url, service);
  const auth = req.headers.get("Authorization") || "";
  const isService = !!service && auth === "Bearer " + service;
  const body = await req.json().catch(() => ({}));
  try {
    let orderId = String(body.orderId || "");
    if (!isService) {
      const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
      const { data: userData, error: userErr } = await userClient.auth.getUser();
      if (userErr || !userData.user) return json({ error: "Sign in first." }, 401);
      const profile = await admin.from("profiles").select("is_admin").eq("id", userData.user.id).maybeSingle();
      if (!profile.data?.is_admin) return json({ error: "Not allowed." }, 403);
      const vin = cleanVin(body.vin);
      if (!vin) return json({ error: "VIN must be 17 characters and cannot include I, O, or Q." }, 400);
      const email = String(userData.user.email || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Your account needs an email so we can send the official PPSR certificate." }, 400);
      const pre = await readPpsrStatus(admin);
      if (pre.down) return json({ error: pre.message || "PPSR is down for weekly maintenance", down: true, reason: pre.reason }, 503);
      // Admin free test searches also need the VIN check terms ticked, and the acceptance is recorded.
      const termsCheck = vinTermsCheck(body);
      if (!termsCheck.ok) return json({ error: termsCheck.error, termsRequired: true }, termsCheck.status);
      const created = await admin.from("vin_check_orders").insert({
        vin,
        email,
        user_id: userData.user.id,
        listing_id: uuidOrNull(body.listingId),
        rego: cleanRego(body.rego),
        plate_state: cleanState(body.state),
        status: "paid",
        terms_accepted_at: new Date().toISOString(),
        terms_version: VIN_TERMS_VERSION
      }).select("id").single();
      if (created.error || !created.data) return json({ error: created.error?.message || "Could not start that search." }, 500);
      orderId = created.data.id;
      const accepted = await recordVinTermsAcceptance(admin, req, { orderId, userId: userData.user.id, email, vin, listingId: uuidOrNull(body.listingId), source: "admin_free" });
      if (!accepted.ok) {
        await admin.from("vin_check_orders").delete().eq("id", orderId);
        return json({ error: "Could not record your agreement to the VIN check terms. Try again." }, 500);
      }
    }
    if (!orderId) return json({ error: "Missing order." }, 400);
    const orderRes = await admin.from("vin_check_orders").select("id,vin,status,result,search_number,report_sent_at,outage_retries,ppsr_fee_status,ppsr_search_requested_at,stripe_payment_intent_id,stripe_checkout_session_id,stripe_refund_id,stripe_refund_idempotency_key,amount_cents,review_status,paid_at,review_reason").eq("id", orderId).maybeSingle();
    if (!orderRes.data) return json({ error: "That order was not found." }, 404);
    let order = orderRes.data;
    const certOnly = isService && body.certificateOnly === true;
    const forceMode = isService && typeof body.mode === "string" ? String(body.mode) : "";
    if (order.status === "complete" && order.result) {
      if (!certOnly) return json({ orderId, status: "complete", result: order.result });
      const prev = order.result as Record<string, unknown>;
      const cert = await certificateStep(admin, orderId, String(prev.searchNumber || order.search_number || ""), modeFor(String(prev.environment || forceMode)), prev);
      return json({ orderId, status: "complete", certificate: cert });
    }
    if (order.status === "refunded") {
      return json({ orderId, status: "refunded", error: order.error || "This payment was refunded." });
    }
    if (order.status === "needs_review" || order.review_status === "needs_review") {
      return json({ orderId, status: "needs_review", error: order.error || "This search needs review." }, 409);
    }
    if (order.status === "searching") {
      return json({ orderId, status: "searching", error: "Search already in progress." }, 409);
    }
    if (isService && order.status !== "paid" && order.status !== "failed" && order.status !== "outage") {
      return json({ error: "That order is not paid." }, 409);
    }
    if (order.ppsr_fee_status === "charged" || order.ppsr_fee_status === "unclear") {
      const settled = await settleSearchFailure(admin, order, {
        fee: order.ppsr_fee_status,
        message: order.error || "A previous search attempt may have been billed. This order needs review.",
        retries: Number(order.outage_retries || 0),
        retryableOutage: false
      });
      return json({ orderId, status: settled.status, error: settled.error }, settled.http);
    }
    const ppsr = await readPpsrStatus(admin);
    const retries = Number(order.outage_retries || 0) + (order.status === "outage" ? 1 : 0);
    if (ppsr.down) {
      const settled = await settleSearchFailure(admin, order, {
        fee: "not_charged",
        message: ppsr.message || OUTAGE_MESSAGE,
        retries,
        retryableOutage: true
      });
      return json({ orderId, status: settled.status, error: settled.error, down: true }, settled.status === "outage" ? 503 : settled.http);
    }
    if (retries > MAX_OUTAGE_RETRIES) {
      const settled = await settleSearchFailure(admin, order, {
        fee: "not_charged",
        message: "PPSR was unavailable after several retries.",
        retries,
        retryableOutage: false
      });
      return json({ orderId, status: settled.status, error: settled.error }, settled.http);
    }
    const claimed = await admin.from("vin_check_orders").update({
      status: "searching",
      error: null,
      outage_retries: retries,
      result: null,
      updated_at: new Date().toISOString()
    }).eq("id", orderId).in("status", ["paid", "failed", "outage"]).select("id,vin,status,result,search_number,report_sent_at,outage_retries,ppsr_fee_status,ppsr_search_requested_at,stripe_payment_intent_id,stripe_checkout_session_id,stripe_refund_id,stripe_refund_idempotency_key,amount_cents,review_status,paid_at,review_reason").maybeSingle();
    if (!claimed.data) {
      const again = await admin.from("vin_check_orders").select("status,result,error").eq("id", orderId).maybeSingle();
      const st = again.data?.status;
      if (st === "searching") return json({ orderId, status: "searching", error: "Search already in progress." }, 409);
      if (st === "complete" && again.data.result) return json({ orderId, status: "complete", result: again.data.result });
      if (st === "refunded" || st === "needs_review") return json({ orderId, status: st, error: again.data?.error }, 409);
      return json({ error: "Could not start that search." }, 409);
    }
    order = claimed.data;
    try {
      const mode = forceMode ? modeFor(forceMode) : ppsrMode();
      const parsed = await searchVin(order.vin, mode, async () => {
        await admin.from("vin_check_orders").update({
          ppsr_search_requested_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }).eq("id", orderId);
      });
      await admin.from("vin_check_orders").update({
        status: "complete",
        result: parsed,
        search_number: parsed.searchNumber || null,
        ppsr_fee_status: "charged",
        error: null,
        updated_at: new Date().toISOString()
      }).eq("id", orderId);
      let cert: unknown = { status: "skipped" };
      // deno-lint-ignore no-explicit-any
      const rt = (globalThis as any).EdgeRuntime;
      const parsedRec = parsed as unknown as Record<string, unknown>;
      const alertJob = stolenAlert(admin, orderId, parsedRec);
      if (parsed.searchNumber) {
        const job = certificateStep(admin, orderId, parsed.searchNumber, mode, parsedRec);
        if (body.waitCertificate !== true && rt && typeof rt.waitUntil === "function") {
          rt.waitUntil(Promise.all([job.catch(() => null), alertJob.catch(() => null)]));
          cert = { status: "queued" };
        } else {
          cert = await job;
          await alertJob.catch(() => null);
        }
      } else if (body.waitCertificate !== true && rt && typeof rt.waitUntil === "function") {
        rt.waitUntil(alertJob.catch(() => null));
      } else {
        await alertJob.catch(() => null);
      }
      return json({ orderId, status: "complete", result: parsed, certificate: cert });
    } catch (err) {
      const classified = classifyFromUnknownError(err, order.ppsr_fee_status);
      const retryableOutage = isOutageError(err) && classified.fee === "not_charged";
      const settled = await settleSearchFailure(admin, order, {
        fee: classified.fee,
        message: retryableOutage ? OUTAGE_MESSAGE + " (" + classified.message.slice(0, 200) + ")" : classified.message,
        retries,
        retryableOutage
      });
      return json(
        { orderId, status: settled.status, error: settled.status === "outage" ? OUTAGE_MESSAGE : settled.error, down: settled.status === "outage" || undefined },
        settled.status === "outage" ? 503 : settled.http
      );
    }
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Search failed." }, 500);
  }
});

const ORDER_COLS = "id,vin,status,result,search_number,error,outage_retries,ppsr_fee_status,ppsr_search_requested_at,stripe_payment_intent_id,stripe_checkout_session_id,stripe_refund_id,stripe_refund_idempotency_key,amount_cents,review_status,paid_at,review_reason";

// deno-lint-ignore no-explicit-any
async function reloadOrder(admin: any, orderId: string) {
  const res = await admin.from("vin_check_orders").select(ORDER_COLS).eq("id", orderId).maybeSingle();
  return res.data;
}

// deno-lint-ignore no-explicit-any
async function settleSearchFailure(admin: any, order: any, opts: {
  fee: PpsrFeeStatus;
  message: string;
  retries: number;
  retryableOutage: boolean;
}) {
  const fee = mergeFeeStatus(order.ppsr_fee_status, opts.fee);
  const message = String(opts.message || "The PPSR search failed.").slice(0, 800);
  const latest = (await reloadOrder(admin, order.id)) || order;
  const hasPayment = !!(latest.stripe_payment_intent_id || latest.stripe_checkout_session_id || latest.amount_cents);
  const retryable = opts.retryableOutage && fee === "not_charged" && Number(opts.retries) <= MAX_OUTAGE_RETRIES;
  if (retryable) {
    await admin.from("vin_check_orders").update({
      status: "outage",
      error: message,
      result: null,
      ppsr_fee_status: fee,
      outage_retries: opts.retries,
      updated_at: new Date().toISOString()
    }).eq("id", order.id);
    return { status: "outage", error: message, http: 503 };
  }
  if (fee === "not_charged" && hasPayment) {
    const refunded = await attemptRefund(admin, { ...latest, ppsr_fee_status: fee }, message);
    if (refunded.ok) return { status: "refunded", error: message, http: 200 };
    await markNeedsReview(admin, { ...latest, ppsr_fee_status: fee }, message, refunded.error || "Refund could not be issued.");
    return { status: "needs_review", error: message, http: 502 };
  }
  if (fee === "not_charged" && !hasPayment) {
    await admin.from("vin_check_orders").update({
      status: "failed",
      error: message,
      ppsr_fee_status: fee,
      updated_at: new Date().toISOString()
    }).eq("id", order.id);
    return { status: "failed", error: message, http: 502 };
  }
  await markNeedsReview(admin, { ...latest, ppsr_fee_status: fee }, message, "PPSR fee is " + fee + ". Automatic refund was not issued.");
  return { status: "needs_review", error: message, http: 502 };
}

// deno-lint-ignore no-explicit-any
async function attemptRefund(admin: any, order: any, message: string) {
  if (order.stripe_refund_id || order.review_status === "refunded" || order.status === "refunded") {
    return { ok: true as const, already: true, refundId: String(order.stripe_refund_id || "already_refunded") };
  }
  const key = order.stripe_refund_idempotency_key || refundIdempotencyKey(String(order.id));
  await admin.from("vin_check_orders").update({
    stripe_refund_idempotency_key: key,
    ppsr_fee_status: "not_charged",
    error: message,
    updated_at: new Date().toISOString()
  }).eq("id", order.id);
  const result = await refundVinPayment({
    stripeKey: Deno.env.get("STRIPE_SECRET_KEY") || "",
    paymentIntentId: order.stripe_payment_intent_id,
    checkoutSessionId: order.stripe_checkout_session_id,
    existingRefundId: order.stripe_refund_id,
    idempotencyKey: key
  });
  if (!result.ok) return result;
  await admin.from("vin_check_orders").update({
    status: "refunded",
    review_status: "refunded",
    ppsr_fee_status: "not_charged",
    stripe_refund_id: result.refundId,
    stripe_refund_idempotency_key: key,
    stripe_payment_intent_id: result.paymentIntentId || order.stripe_payment_intent_id,
    refunded_at: new Date().toISOString(),
    error: message,
    updated_at: new Date().toISOString()
  }).eq("id", order.id);
  return result;
}

// deno-lint-ignore no-explicit-any
async function markNeedsReview(admin: any, order: any, message: string, reason: string) {
  await admin.from("vin_check_orders").update({
    status: "needs_review",
    review_status: "needs_review",
    review_reason: String(reason || "").slice(0, 800),
    ppsr_fee_status: mergeFeeStatus(order.ppsr_fee_status, order.ppsr_fee_status || "unclear"),
    error: String(message || "").slice(0, 800),
    updated_at: new Date().toISOString()
  }).eq("id", order.id);
  try {
    await admin.rpc("notify_vin_order_review", { p_order_id: order.id });
  } catch (_e) {
    /* review_status is already visible on the order and in admin_actions if the RPC ran. */
  }
}

type Mode = { prefix: string; target: string };

function modeFor(value: string): Mode {
  return value.trim().toLowerCase().startsWith("disc") ? { prefix: "/disc", target: "Discovery" } : { prefix: "/prod", target: "Production" };
}

function ppsrMode(): Mode {
  return modeFor(Deno.env.get("PPSR_MODE") || "production");
}

function relayEndpoint(mode: Mode) {
  const rawBase = (Deno.env.get("PPSR_RELAY_URL") || "").trim();
  const secret = Deno.env.get("RELAY_SECRET") || "";
  if (!rawBase || !secret) throw new PpsrSearchError("PPSR relay is not configured.", { requested: false });
  let origin = "";
  try { origin = new URL(rawBase).origin; } catch { throw new PpsrSearchError("PPSR relay URL is not valid.", { requested: false }); }
  return { endpoint: origin + mode.prefix + SEARCH_SUFFIX, secret };
}

async function searchVin(vin: string, mode: Mode, onRequested?: () => Promise<void>) {
  let requested = false;
  try {
    const { endpoint, secret } = relayEndpoint(mode);
    const target = mode.target;
    const messageId = crypto.randomUUID();
    const created = new Date().toISOString();
    const envelope = `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Header><TargetEnvironment xmlns="http://schemas.ppsr.gov.au/2022/11/services">${xml(target)}</TargetEnvironment><wsse:Security s:mustUnderstand="1" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd"><wsse:UsernameToken wsu:Id="UsernameToken-1"><wsse:Username>{{PPSR_USERNAME}}</wsse:Username><wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">{{PPSR_PASSWORD}}</wsse:Password><wsu:Created>${created}</wsu:Created></wsse:UsernameToken></wsse:Security></s:Header><s:Body><SearchBySerialNumberRequestMessage xmlns="http://schemas.ppsr.gov.au/2022/11/services"><SearchBySerialNumberRequest xmlns:d="http://schemas.ppsr.gov.au/2016/05/data" xmlns:a="http://schemas.ppsr.gov.au/2011/04/data" xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><d:CustomersRequestMessageId>${xml(messageId)}</d:CustomersRequestMessageId><d:CustomersUserDefinedFields i:nil="true"/><d:SearchCriteria><a:IncludeArchived>false</a:IncludeArchived><a:IncludeCurrent>true</a:IncludeCurrent><a:IncludeExpired>false</a:IncludeExpired><a:IncludeRemoved>false</a:IncludeRemoved><a:SerialNumber>${xml(vin)}</a:SerialNumber><a:SerialNumberType>VIN</a:SerialNumberType></d:SearchCriteria></SearchBySerialNumberRequest></SearchBySerialNumberRequestMessage></s:Body></s:Envelope>`;
    requested = true;
    if (onRequested) await onRequested();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
        SOAPAction: '"' + SOAP_ACTION + '"',
        Authorization: "Bearer " + secret
      },
      body: envelope
    });
    const xmlText = await res.text();
    const fault = tag(xmlText, "faultstring");
    const searchNumber = tag(xmlText, "SearchNumber");
    const transactionId = tag(xmlText, "PpsrTransactionId");
    const searchedAt = tag(xmlText, "SearchExecutedDateTime");
    if (!res.ok || fault) {
      throw new PpsrSearchError(fault || "PPSR did not accept that search.", {
        requested: true,
        httpStatus: res.status,
        fault,
        searchNumber,
        transactionId,
        searchedAt
      });
    }
    return parseSearch(xmlText, target);
  } catch (err) {
    if (err instanceof PpsrSearchError) throw err;
    const message = err instanceof Error ? err.message : "The PPSR search failed.";
    throw new PpsrSearchError(message, { requested });
  }
}

const SOAP_NS = "http://schemas.ppsr.gov.au/2022/11/services";
const ACTION_BASE = "http://schemas.ppsr.gov.au/2022/11/services/CollateralRegistrationSearchService2022/";

function envelope(target: string, inner: string) {
  const created = new Date().toISOString();
  return `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Header><TargetEnvironment xmlns="${SOAP_NS}">${xml(target)}</TargetEnvironment><wsse:Security s:mustUnderstand="1" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd"><wsse:UsernameToken wsu:Id="UsernameToken-1"><wsse:Username>{{PPSR_USERNAME}}</wsse:Username><wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">{{PPSR_PASSWORD}}</wsse:Password><wsu:Created>${created}</wsu:Created></wsse:UsernameToken></wsse:Security></s:Header><s:Body>${inner}</s:Body></s:Envelope>`;
}

async function callPpsr(mode: Mode, operation: string, inner: string) {
  const { endpoint, secret } = relayEndpoint(mode);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "text/xml; charset=utf-8", SOAPAction: '"' + ACTION_BASE + operation + '"', Authorization: "Bearer " + secret },
    body: envelope(mode.target, inner)
  });
  const text = await res.text();
  const fault = tag(text, "faultstring");
  if (!res.ok || fault) throw new Error(fault || ("PPSR " + operation + " failed (" + res.status + ")."));
  return text;
}

function commonFields(prefix: string) {
  return `<d:CustomersRequestMessageId>${xml(prefix + "-" + crypto.randomUUID())}</d:CustomersRequestMessageId><d:CustomersUserDefinedFields i:nil="true"/>`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Requests the official search certificate for the whole serial number search (free with the search),
// polls RetrieveSearchCertificate, then emails ONLY the certificate PDF to the customer and the IM DRIVN inbox.
async function certificateStep(admin: ReturnType<typeof createClient>, orderId: string, searchNumber: string, mode: Mode, result: Record<string, unknown>) {
  const prior = (result.certificate || {}) as Record<string, unknown>;
  const save = async (cert: Record<string, unknown>) => {
    const merged = { ...result, certificate: cert };
    await admin.from("vin_check_orders").update({ result: merged, updated_at: new Date().toISOString() }).eq("id", orderId);
    return cert;
  };
  if (!searchNumber) return save({ status: "failed", error: "No search number." });
  let number = String(prior.number || "");
  let expiry = String(prior.accessExpiry || "");
  try {
    if (!number) {
      const req = await callPpsr(mode, "RequestSearchCertificate",
        `<RequestSearchCertificateRequestMessage xmlns="${SOAP_NS}"><RequestSearchCertificateRequest xmlns:d="http://schemas.ppsr.gov.au/2016/05/data" xmlns:i="http://www.w3.org/2001/XMLSchema-instance">${commonFields("imd-rc")}<d:SearchNumber>${xml(searchNumber)}</d:SearchNumber></RequestSearchCertificateRequest></RequestSearchCertificateRequestMessage>`);
      number = tag(req, "SearchCertificateNumber");
      expiry = tag(req, "AccessToSearchCertificateExpiryTime");
      if (!number) throw new Error("PPSR did not return a certificate number.");
      await save({ status: "requested", number, accessExpiry: expiry, requestedTransactionId: tag(req, "PpsrTransactionId") });
    }
    let file = "";
    let fileName = "";
    for (const wait of [1000, 3000, 5000, 10000, 10000, 15000]) {
      await sleep(wait);
      const got = await callPpsr(mode, "RetrieveSearchCertificate",
        `<RetrieveSearchCertificateRequestMessage xmlns="${SOAP_NS}"><RetrieveSearchCertificateRequest xmlns:d="http://schemas.ppsr.gov.au/2016/05/data" xmlns:i="http://www.w3.org/2001/XMLSchema-instance">${commonFields("imd-gc")}<d:SearchCertificateNumber>${xml(number)}</d:SearchCertificateNumber></RetrieveSearchCertificateRequest></RetrieveSearchCertificateRequestMessage>`);
      const m = got.match(/<(?:[\w.-]+:)?SearchCertificateFile\b[^>]*>([^<]+)</);
      if (m && m[1].trim()) {
        file = m[1].replace(/\s+/g, "");
        fileName = tag(got, "SearchCertificateFileName") || ("PPSR Search Certificate " + number + ".pdf");
        expiry = tag(got, "AccessToSearchCertificateExpiryTime") || expiry;
        break;
      }
    }
    if (!file) return save({ status: "pending", number, accessExpiry: expiry, error: "Certificate not ready yet. Retry with certificateOnly." });
    let storagePath = String(prior.storagePath || "");
    try {
      const safeName = (fileName || ("PPSR Search Certificate " + number + ".pdf")).replace(/[^\w.\- ]+/g, "_");
      const path = orderId + "/" + safeName;
      const bin = atob(file);
      const raw = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
      const up = await admin.storage.from("vin-certificates").upload(path, raw, { contentType: "application/pdf", upsert: true });
      if (!up.error) storagePath = path;
    } catch (_e) {
      // Email still goes out even if the on-site copy could not be stored.
    }
    const sent = await admin.rpc("send_vin_certificate_email", { p_order_id: orderId, p_pdf_base64: file, p_filename: fileName, p_certificate_number: number });
    if (sent.error) return save({ status: "email_failed", number, fileName, storagePath: storagePath || null, accessExpiry: expiry, error: sent.error.message });
    return save({ status: "emailed", number, fileName, storagePath: storagePath || null, accessExpiry: expiry, emailedAt: new Date().toISOString() });
  } catch (err) {
    return save({ status: "failed", number: number || null, accessExpiry: expiry || null, error: (err instanceof Error ? err.message : "Certificate failed.").slice(0, 400) });
  }
}


function isStolenResult(result: Record<string, unknown> | null | undefined) {
  const nev = (result && result.nevdis || {}) as Record<string, unknown>;
  const records = Array.isArray(nev.stolenRecords) ? nev.stolenRecords : [];
  if (records.length) return true;
  const text = String(nev.stolen || "").trim().toLowerCase();
  if (!text || text === "no record" || text === "not stated" || text === "-" || text.startsWith("not verified")) return false;
  return true;
}

async function stolenAlert(admin: ReturnType<typeof createClient>, orderId: string, result: Record<string, unknown>) {
  if (!isStolenResult(result)) return null;
  const sent = await admin.rpc("record_vin_stolen_alert", { p_order_id: orderId });
  if (sent.error) console.error("vin stolen alert failed", sent.error.message);
  return sent.data || null;
}

function parseSearch(xmlText: string, environment: string) {
  const summary = block(xmlText, "SearchSummary") || xmlText;
  const searchNumber = tag(summary, "SearchNumber");
  const countRaw = tag(summary, "ResultCount");
  const registrations = blocks(xmlText, "ResultDetail").map((item) => {
    const party = tag(item, "OrganisationName") || [tag(item, "GivenNames"), tag(item, "FamilyName")].filter(Boolean).join(" ");
    return {
      securedParty: party,
      collateralClass: tag(item, "CollateralClassDescription") || tag(item, "CollateralClassType") || tag(item, "CollateralType"),
      start: tag(item, "RegistrationStartTime"),
      end: tag(item, "RegistrationEndTime"),
      registrationNumber: tag(item, "RegistrationNumber")
    };
  }).filter((row) => row.securedParty || row.collateralClass || row.registrationNumber || row.start);
  const nevdisBlock = block(xmlText, "NevdisData");
  const verificationStatus = tag(nevdisBlock, "VerificationStatus");
  const vehicleBlock = block(nevdisBlock, "NevdisVehicle") || nevdisBlock;
  const found = verificationStatus.toLowerCase() === "found";
  const stolenList = allTags(vehicleBlock, "StolenSummary");
  const writtenOffList = allTags(vehicleBlock, "WrittenOffSummary");
  const statusText = (list: string[]) => list.length ? list.join("; ") : found ? "No record" : verificationStatus ? "Not verified (" + verificationStatus + ")" : "";
  const vehicle = {
    verificationStatus,
    stolen: statusText(stolenList),
    stolenRecords: stolenList,
    writtenOff: statusText(writtenOffList),
    writtenOffRecords: writtenOffList,
    make: tag(vehicleBlock, "Make"),
    model: tag(vehicleBlock, "Model"),
    year: tag(vehicleBlock, "ManufactureYear") || tag(vehicleBlock, "ComplianceYearMonth"),
    colour: tag(vehicleBlock, "Colour"),
    bodyType: tag(vehicleBlock, "BodyType"),
    vehicleType: tag(vehicleBlock, "VehicleType"),
    compliance: tag(vehicleBlock, "ComplianceYearMonth"),
    engineNumber: tag(vehicleBlock, "EngineNumber"),
    rego: tag(vehicleBlock, "PlateNumber"),
    regoExpiry: tag(vehicleBlock, "ExpiryDate"),
    jurisdiction: tag(vehicleBlock, "Jurisdiction")
  };
  const registrationCount = countRaw !== "" && Number.isFinite(Number(countRaw)) ? Number(countRaw) : registrations.length;
  return {
    searchNumber,
    registrationCount,
    registrations,
    nevdis: vehicle,
    environment: tag(xmlText, "RequestProcessedByEnvironment") || environment,
    transactionId: tag(xmlText, "PpsrTransactionId"),
    searchedAt: tag(summary, "SearchExecutedDateTime"),
    messages: allTags(block(xmlText, "PpsrResponseMessages"), "string")
  };
}

function allTags(xmlText: string, name: string) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>([^<]*)</(?:[\\w.-]+:)?${name}>`, "gi");
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xmlText))) { const v = decode(match[1].trim()); if (v) out.push(v); }
  return out;
}

function flag(xmlText: string, names: string[]) {
  for (const name of names) {
    const value = tag(xmlText, name);
    if (value) return value;
  }
  return "";
}

function tag(xmlText: string, name: string) {
  const found = xmlText.match(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>([^<]*)</(?:[\\w.-]+:)?${name}>`, "i"));
  return found ? decode(found[1].trim()) : "";
}

function block(xmlText: string, name: string) {
  return blocks(xmlText, name)[0] || "";
}

function blocks(xmlText: string, name: string) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w.-]+:)?${name}>`, "gi");
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xmlText))) out.push(match[1]);
  return out;
}

function decode(value: string) {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function xml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function cleanVin(value: unknown) {
  const vin = String(value || "").trim().toUpperCase();
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : "";
}

function cleanRego(value: unknown) {
  const rego = String(value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  return rego || null;
}

function cleanState(value: unknown) {
  const state = String(value || "").trim().toUpperCase();
  return ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].includes(state) ? state : null;
}

function uuidOrNull(value: unknown) {
  const id = String(value || "");
  return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" }
  });
}
