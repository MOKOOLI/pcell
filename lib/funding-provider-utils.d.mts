export function classifyStoredGrantAvailability(result: unknown): { status: "available" | "unavailable" | "error"; returned: number; errorCode?: string; message?: string };
