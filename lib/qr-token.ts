import crypto from "crypto";

const QR_VERSION = "1";
const QR_SCHEME = "hakobin://scan";

function getSecret(): string {
  return process.env.QR_SIGNING_SECRET || "dev-only-change-me";
}

function sign(value: string): string {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("hex");
}

export function buildSignedQrPayload(slipNumber: string): string {
  const ts = String(Math.floor(Date.now() / 1000));
  const base = `v=${QR_VERSION}&slip=${encodeURIComponent(slipNumber)}&ts=${ts}`;
  const sig = sign(base);
  return `${QR_SCHEME}?${base}&sig=${sig}`;
}

export function parseAndVerifyQrPayload(raw: string): {
  ok: boolean;
  slipNumber?: string;
  reason?: string;
} {
  const value = String(raw || "").trim();
  if (!value) return { ok: false, reason: "empty" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "invalid_url" };
  }

  if (url.protocol !== "hakobin:" || url.hostname !== "scan") {
    return { ok: false, reason: "not_hakobin_qr" };
  }

  const v = url.searchParams.get("v") || "";
  const slip = url.searchParams.get("slip") || "";
  const ts = url.searchParams.get("ts") || "";
  const sig = url.searchParams.get("sig") || "";
  if (!v || !slip || !ts || !sig) {
    return { ok: false, reason: "missing_params" };
  }
  if (v !== QR_VERSION) return { ok: false, reason: "unsupported_version" };

  const base = `v=${v}&slip=${encodeURIComponent(slip)}&ts=${ts}`;
  const expected = sign(base);
  if (sig !== expected) return { ok: false, reason: "bad_signature" };

  return { ok: true, slipNumber: slip };
}

