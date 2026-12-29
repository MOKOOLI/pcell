import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Keep this inventory aligned with every write route hardened by the
// streaming-body-limit rollout. A route added here must use the shared reader.
const boundedWriteRoutes = [
  "app/api/collaborations/route.ts",
  "app/api/connect/messages/route.ts",
  "app/api/connect/scientist-profile/route.ts",
  "app/api/editorial/collaborations/route.ts",
  "app/api/editorial/event-sessions/route.ts",
  "app/api/editorial/events/route.ts",
  "app/api/editorial/route.ts",
  "app/api/events/[id]/questions/route.ts",
  "app/api/events/[id]/registrations/route.ts",
  "app/api/events/submissions/route.ts",
  "app/api/newsletter/campaigns/route.ts",
  "app/api/newsletter/subscribe/route.ts",
  "app/api/notifications/route.ts",
  "app/api/opportunities/route.ts",
];

test("every hardened write route enforces a streaming JSON byte limit", () => {
  for (const path of boundedWriteRoutes) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    assert.match(source, /readLimitedJsonBody/, `${path} must use the shared streaming JSON reader`);
    assert.doesNotMatch(source, /req\.json\s*\(/, `${path} must not parse an unbounded request body`);
    const limits = [...source.matchAll(/readLimitedJsonBody\(req,\s*(\d+)\)/g)]
      .map((match) => Number(match[1]));
    assert.ok(
      limits.length > 0 && limits.every((limit) =>
        Number.isSafeInteger(limit) && limit > 0 && limit <= 24000
      ),
      `${path} must use explicit safe byte ceilings`,
    );
  }
});
