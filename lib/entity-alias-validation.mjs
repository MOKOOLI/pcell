/**
 * Pure request-body helpers for the entity-alias review endpoint.
 * Kept independent of Next.js and Neon so boundary cases can be tested offline.
 */
export async function readLimitedBody(request, maxBytes = 4000) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      const error = new Error("REQUEST_TOO_LARGE");
      error.code = "REQUEST_TOO_LARGE";
      throw error;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

export function parseEntityAliasReviewBody(rawBody) {
  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return { ok: false, error: "invalid_json" };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "invalid_action" };
  }
  const id = body.id;
  const decision = body.decision;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1500) : null;
  // The UI sends IDs as JSON numbers; reject coercible strings and booleans.
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1 ||
      (decision !== "accepted" && decision !== "rejected")) {
    return { ok: false, error: "invalid_action" };
  }
  return { ok: true, value: { id, decision, note } };
}
