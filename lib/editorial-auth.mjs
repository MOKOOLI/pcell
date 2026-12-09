export function resolveEditorialAccount(configured, legacyUser, legacyPass, authHeader) {
  let accounts = [];
  if (configured) {
    try {
      const parsed = JSON.parse(configured);
      if (Array.isArray(parsed)) {
        accounts = parsed.filter((item) =>
          item && typeof item === "object" &&
          typeof item.username === "string" && item.username.length > 0 &&
          typeof item.password === "string" && item.password.length >= 16 &&
          ["editor", "admin"].includes(item.role)
        );
      }
    } catch {
      return { kind: "invalid_config" };
    }
  } else if (legacyUser && legacyPass) {
    accounts = [{ username: legacyUser, password: legacyPass, role: "admin" }];
  }
  if (!accounts.length) return { kind: "unconfigured" };

  let decoded = "";
  try {
    decoded = authHeader.startsWith("Basic ") ? atob(authHeader.slice(6)) : "";
  } catch {
    decoded = "";
  }
  const separator = decoded.indexOf(":");
  const username = separator >= 0 ? decoded.slice(0, separator) : "";
  const password = separator >= 0 ? decoded.slice(separator + 1) : "";
  const account = accounts.find((item) => item.username === username && item.password === password);
  return account ? { kind: "authenticated", account } : { kind: "unauthorized" };
}

export function createTrustedEditorialHeaders(originalHeaders, account) {
  const headers = new Headers(originalHeaders);
  if (account) {
    headers.set("x-pcell-editorial-actor", account.username);
    headers.set("x-pcell-editorial-role", account.role);
  } else {
    headers.delete("x-pcell-editorial-actor");
    headers.delete("x-pcell-editorial-role");
  }
  return headers;
}

export function canApproveCampaign(role) {
  return role === "admin";
}

export function canReviewEntityAliases(role) {
  return role === "admin";
}
