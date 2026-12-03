// Snapshot of what a member agrees to when they tick the box on the VIN confirm screen.
// If the "PPSR VIN check" section of the terms page (app.js termsPage and terms.html) or the
// checkbox wording in app.js changes, update VIN_TERMS_TEXT / VIN_TERMS_LABEL here and bump
// VIN_TERMS_VERSION here AND in app.js (VIN_TERMS_VERSION). Both functions import this file.
//
// Every acceptance row stores the version, the SHA-256 of label + text below, and the label,
// so the exact wording agreed to can be rebuilt from this file in git history.
export const VIN_TERMS_VERSION = "2026-12-03";
export const VIN_TERMS_LABEL = "I agree to the VIN check terms.";
export const VIN_TERMS_TEXT = [
  "A PPSR VIN check costs $10. After payment, a summary of the search opens on IM DRIVN, and the official PPSR search certificate is emailed to you as a PDF. It is a search of the register, not a promise from us about the car.",
  "IM DRIVN accepts no responsibility or liability for cars that are written off, stolen, or have registered security interests and financial encumbrances.",
  "Incorrect VIN searches will not be refunded. It is your responsibility to obtain the correct VIN from the seller. We recommend getting a photo of the build and compliance plate, rather than relying on a written number sent by message.",
  "We accept no liability for incorrect reports, as we obtain them directly from PPSR.",
  "A car may be stolen, written off or have registered security interests that have not yet been reported or updated on the PPSR. A clear result is not a guarantee, and IM DRIVN accepts no liability for records that are missing or not yet updated.",
  "Once the report has been supplied, the fee is not refundable, except where the Australian Consumer Law says otherwise.",
  "If PPSR is down for weekly maintenance or another outage, the VIN check will not take payment or produce a report until the register is available again."
].join("\n\n");

// deno-lint-ignore no-explicit-any
type Admin = any;

export async function vinTermsSha256(): Promise<string> {
  const bytes = new TextEncoder().encode(VIN_TERMS_LABEL + "\n\n" + VIN_TERMS_TEXT);
  const dig = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The client sends termsAccepted: true and termsVersion. Anything else is refused, and a stale
// page that shows older wording is refused so what is stored always matches what was shown.
export function vinTermsCheck(body: Record<string, unknown>): { ok: true } | { ok: false; status: number; error: string } {
  if (body.termsAccepted !== true) {
    return { ok: false, status: 400, error: "Tick the box to agree to the VIN check terms. Reload the page if you do not see it." };
  }
  if (String(body.termsVersion || "") !== VIN_TERMS_VERSION) {
    return { ok: false, status: 409, error: "The VIN check terms were updated. Reload the page and agree again." };
  }
  return { ok: true };
}

function clean(value: string | null, max: number) {
  const v = String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return v ? v.slice(0, max) : null;
}

export function requestIp(req: Request): string | null {
  const cf = clean(req.headers.get("cf-connecting-ip"), 64);
  if (cf) return cf;
  const fwd = String(req.headers.get("x-forwarded-for") || "").split(",")[0];
  return clean(fwd, 64);
}

export function requestAgent(req: Request): string | null {
  return clean(req.headers.get("user-agent"), 400);
}

// Writes the permanent acceptance row (service role only). Returns ok=false if it could not be saved,
// and the caller must then remove the new order and refuse.
export async function recordVinTermsAcceptance(admin: Admin, req: Request, row: {
  orderId: string;
  userId: string;
  email: string;
  vin: string;
  listingId: string | null;
  source: "checkout" | "admin_free";
}): Promise<{ ok: boolean; error?: string }> {
  const sha = await vinTermsSha256();
  const res = await admin.from("vin_terms_acceptances").insert({
    order_id: row.orderId,
    user_id: row.userId,
    email: row.email,
    vin: row.vin,
    listing_id: row.listingId,
    terms_version: VIN_TERMS_VERSION,
    terms_sha256: sha,
    checkbox_text: VIN_TERMS_LABEL,
    source: row.source,
    ip: requestIp(req),
    user_agent: requestAgent(req)
  });
  if (res.error) return { ok: false, error: String(res.error.message || "insert failed") };
  return { ok: true };
}
