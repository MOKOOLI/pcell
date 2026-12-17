export type EditorialGuardResult =
  | { kind: "public" }
  | { kind: "unavailable" }
  | { kind: "unauthorized" }
  | { kind: "authorized"; account: { username: string; role: "editor" | "admin" }; headers: Headers };

export function authorizeEditorialRequest(input: {
  pathname: string;
  headers: Headers;
  configured?: string;
  legacyUser?: string;
  legacyPass?: string;
}): EditorialGuardResult;
