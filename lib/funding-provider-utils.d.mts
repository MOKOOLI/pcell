export function classifyStoredGrantAvailability(result: unknown, returned?: number): { status: "available" | "unavailable" | "error"; returned: number; errorCode?: string; message?: string };
export function fundingProviderFailure(provider: "nihReporter" | "europePmcGrist"): { status: "error"; returned: 0; errorCode: "provider_request_failed"; message: string };
