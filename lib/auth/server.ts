import { cookies } from "next/headers";
import { createNeonAuth } from "@neon/auth/next/server";
import { verifyHs256 } from "@/lib/auth/sso";

let authInstance: ReturnType<typeof createNeonAuth> | null = null;

export function getAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !cookieSecret || cookieSecret.length < 32) return null;
  if (!authInstance) {
    authInstance = createNeonAuth({
      baseUrl,
      cookies: { secret: cookieSecret },
    });
  }
  return authInstance;
}

async function getBioAIFlowSession() {
  const secret = process.env.PCELL_SSO_COOKIE_SECRET || "";
  const issuerValue = process.env.BIOAIFLOW_SSO_ISSUER || "https://primer-ai.onrender.com";
  const issuer = issuerValue.endsWith("/") ? issuerValue.slice(0, -1) : issuerValue;
  const audience = process.env.BIOAIFLOW_SSO_CLIENT_ID || "";
  if (secret.length < 32 || !audience) return null;
  const jar = await cookies();
  const token = jar.get("pcell_sso_session")?.value || "";
  if (!token) return null;
  const claims = verifyHs256(token, secret);
  const now = Math.floor(Date.now() / 1000);
  if (!claims || claims.iss !== issuer || claims.aud !== audience ||
      typeof claims.sub !== "string" || !claims.sub ||
      typeof claims.email !== "string" || claims.emailVerified !== true ||
      typeof claims.exp !== "number" || claims.exp <= now) return null;
  return {
    user: {
      id: `sso:${claims.sub}`,
      email: claims.email,
      emailVerified: true,
      name: typeof claims.name === "string" ? claims.name : claims.email,
    },
    session: { expiresAt: new Date(claims.exp * 1000) },
  };
}

export async function getMemberSession() {
  const sharedSession = await getBioAIFlowSession();
  if (sharedSession) return sharedSession;
  const auth = getAuth();
  if (auth) {
    try {
      const result = await auth.getSession();
      if (result.data?.user) return result.data;
    } catch {
      // A missing or unavailable local Neon Auth session must not block sign-in.
    }
  }
  return null;
}
