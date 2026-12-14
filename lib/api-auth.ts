import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import type { NextRequest } from "next/server";

const database = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
};
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export type ApiPrincipal = { keyPrefix: string; name: string; plan: string; dailyLimit: number; scopes: string[] };
export type ApiAuthResult =
  | { ok: true; principal: ApiPrincipal }
  | { ok: false; status: 401 | 403 | 429 | 503; error: string };

export async function authenticateApiRequest(request: NextRequest, resource: string): Promise<ApiAuthResult> {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(pcell_[A-Za-z0-9_-]{32,})$/);
  if (!match) return { ok: false, status: 401, error: "A valid PCELL API bearer key is required." };
  try {
    const rows = await database()`
      UPDATE pcell_api_keys
      SET requests_today = CASE WHEN usage_date IS DISTINCT FROM CURRENT_DATE THEN 1 ELSE requests_today + 1 END,
          usage_date = CURRENT_DATE,
          last_used_at = now()
      WHERE key_hash = ${digest(match[1])}
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > now())
      RETURNING key_prefix, name, plan, daily_limit, scopes, requests_today
    `;
    const row = rows[0] as any;
    if (!row) return { ok: false, status: 401, error: "The API key is invalid, expired or revoked." };
    const scopes = Array.isArray(row.scopes) ? row.scopes as string[] : [];
    if (!scopes.includes("*") && !scopes.includes(resource)) {
      return { ok: false, status: 403, error: "This API key does not include the requested resource scope." };
    }
    const principal: ApiPrincipal = {
      keyPrefix: String(row.key_prefix), name: String(row.name), plan: String(row.plan),
      dailyLimit: Number(row.daily_limit), scopes,
    };
    if (Number(row.requests_today) > principal.dailyLimit) {
      await recordApiUsage(principal.keyPrefix, request.nextUrl.pathname, 429);
      return { ok: false, status: 429, error: "Daily API quota exceeded.", };
    }
    return { ok: true, principal };
  } catch (error) {
    console.error("[PCELL API] Authentication store unavailable:", error instanceof Error ? error.name : "UnknownError");
    return { ok: false, status: 503, error: "API authentication is temporarily unavailable. Apply the developer API migration." };
  }
}

export async function recordApiUsage(keyPrefix: string, endpoint: string, statusCode: number) {
  try {
    await database()`
      INSERT INTO pcell_api_usage (key_prefix, endpoint, status_code)
      VALUES (${keyPrefix}, ${endpoint.slice(0, 180)}, ${statusCode})
    `;
  } catch (error) {
    console.error("[PCELL API] Usage audit write failed:", error instanceof Error ? error.name : "UnknownError");
  }
}

export function createApiKey() {
  const secret = randomBytes(32).toString("base64url");
  const key = `pcell_${secret}`;
  return { key, keyHash: digest(key), keyPrefix: key.slice(0, 13) };
}

export function constantTimeTokenMatch(provided: string, expected: string) {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
