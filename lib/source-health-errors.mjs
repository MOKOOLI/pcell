const QUOTA_PATTERNS = /\\b(?:quota|usage limit|data transfer|compute hours|plan limit)\\b/i;

function readStatus(error) {
  const values = [error?.status, error?.statusCode, error?.cause?.status, error?.cause?.statusCode];
  for (const value of values) {
    const status = Number(value);
    if (Number.isInteger(status) && status >= 100 && status <= 599) return status;
  }
  return null;
}

export function sanitizeSourceHealthError(error, maxLength = 320) {
  let message = String(error?.message ?? error?.cause?.message ?? error ?? "Unknown source error")
    .split(/\\r?\\n/)[0]
    .replace(/https?:\\/\\/[^\\s"'<>]+/gi, (raw) => {
      try {
        const url = new URL(raw.replace(/[),.;]+$/, ""));
        return `${url.origin}${url.pathname} [query omitted]`;
      } catch {
        return "[URL omitted]";
      }
    })
    .replace(/\\b(?:authorization|bearer|token|password|secret|api[_-]?key|access[_-]?key|signature|sig)\\b\\s*[:=]\\s*[^\\s,;]+/gi, "$1=[REDACTED]")
    .replace(/\\b[A-Za-z0-9_-]{32,}\\b/g, "[REDACTED]")
    .replace(/\\s+/g, " ")
    .trim();
  if (!message) message = "Unknown source error";
  return message.length > maxLength ? `${message.slice(0, maxLength - 1)}…` : message;
}

export function classifySourceHealthError(error) {
  const status = readStatus(error);
  const message = String(error?.message ?? error?.cause?.message ?? "");

  if (status === 402 || (QUOTA_PATTERNS.test(message) && /\\b402\\b/i.test(message))) {
    return {
      code: "database_quota_exceeded",
      retryable: false,
      message: "Database quota limit reached. Source telemetry is temporarily unavailable; indexed-data status is unknown.",
    };
  }
  if (status === 429) {
    return {
      code: "database_rate_limited",
      retryable: true,
      message: "Database requests are temporarily rate-limited. Source telemetry is unavailable for this request.",
    };
  }
  if (status !== null && status >= 500) {
    return {
      code: "database_service_unavailable",
      retryable: true,
      message: "The database service is temporarily unavailable. Source telemetry could not be verified.",
    };
  }
  return {
    code: "source_health_query_failed",
    retryable: true,
    message: "Source health could not be queried. No conclusion about source connectivity or indexed records can be drawn.",
  };
}
