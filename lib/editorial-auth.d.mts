export type EditorialRole = "editor" | "admin";
export type EditorialAccount = { username: string; password: string; role: EditorialRole };
export type EditorialAuthResult =
  | { kind: "invalid_config" }
  | { kind: "unconfigured" }
  | { kind: "unauthorized" }
  | { kind: "authenticated"; account: EditorialAccount };
export function resolveEditorialAccount(
  configured: string | undefined,
  legacyUser: string | undefined,
  legacyPass: string | undefined,
  authHeader: string
): EditorialAuthResult;
export function createTrustedEditorialHeaders(
  originalHeaders: HeadersInit,
  account: Pick<EditorialAccount, "username" | "role"> | null
): Headers;
export function canApproveCampaign(role: string | null | undefined): boolean;

export function canReviewEntityAliases(role: string | null | undefined): boolean;
