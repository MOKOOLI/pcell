import { createTrustedEditorialHeaders, resolveEditorialAccount } from "./editorial-auth.mjs";

const PROTECTED_PATHS = [
  /^\/(?:fa|en)\/editorial(?:\/|$)/,
  /^\/api\/editorial(?:\/|$)/,
];

export function authorizeEditorialRequest({
  pathname,
  headers,
  configured,
  legacyUser,
  legacyPass,
}) {
  if (!PROTECTED_PATHS.some((pattern) => pattern.test(pathname))) {
    return { kind: "public" };
  }
  const result = resolveEditorialAccount(
    configured,
    legacyUser,
    legacyPass,
    headers.get("authorization") || "",
  );
  if (result.kind !== "authenticated") {
    return { kind: result.kind === "unconfigured" || result.kind === "invalid_config" ? "unavailable" : "unauthorized" };
  }
  return {
    kind: "authorized",
    account: { username: result.account.username, role: result.account.role },
    headers: createTrustedEditorialHeaders(headers, result.account),
  };
}
