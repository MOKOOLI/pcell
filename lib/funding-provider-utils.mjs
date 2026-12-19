export function classifyStoredGrantAvailability(result, returned = 0) {
  if (result?.available === true) return { status: "available", returned };
  const errorCode = typeof result?.errorCode === "string" ? result.errorCode : "";
  if (!errorCode || errorCode === "database_not_configured") {
    return { status: "unavailable", returned: 0, errorCode: errorCode || undefined,
      message: "Stored Grants.gov records are not configured or available." };
  }
  return { status: "error", returned: 0, errorCode,
    message: typeof result?.message === "string" ? result.message : "Stored Grants.gov records could not be queried." };
}


export function fundingProviderFailure(provider) {
  const messages = {
    nihReporter: "NIH RePORTER could not complete this request. Retry later or consult the provider directly.",
    europePmcGrist: "Europe PMC GRIST could not complete this request. Retry later or consult the provider directly.",
  };
  return {
    status: "error",
    returned: 0,
    errorCode: "provider_request_failed",
    message: messages[provider] || "External funding provider request failed. Retry later.",
  };
}
