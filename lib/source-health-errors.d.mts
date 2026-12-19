export type SourceHealthDiagnostic = {
  code: "database_quota_exceeded" | "database_rate_limited" | "database_service_unavailable" | "source_health_query_failed";
  retryable: boolean;
  message: string;
};
export function classifySourceHealthError(error: unknown): SourceHealthDiagnostic;
