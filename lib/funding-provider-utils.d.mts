export function classifyStoredGrantAvailability(result: unknown, returned?: number): { status: "available" | "unavailable" | "error"; returned: number; errorCode?: string; message?: string };
