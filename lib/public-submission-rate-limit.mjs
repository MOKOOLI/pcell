import { createHash } from "node:crypto";

export function hashPublicSubmissionRequester(req, secret) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")?.trim()
    || "unknown";
  const pepper = typeof secret === "string" && secret.trim() ? secret.trim() : "pcell-public";
  return createHash("sha256").update(pepper + ":" + forwarded).digest("hex");
}
