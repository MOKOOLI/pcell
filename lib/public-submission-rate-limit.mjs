import { createHash } from "node:crypto";

export function hashPublicSubmissionRequester(req, secret) {
  if (typeof secret !== "string" || secret.trim().length < 32) {
    throw new Error("RATE_LIMIT_SECRET_MISSING");
  }
  // Vercel sets x-real-ip at the edge. Do not trust the client-controlled
  // first entry in x-forwarded-for for abuse-control identity.
  const requester = req.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(secret.trim() + ":" + requester).digest("hex");
}
