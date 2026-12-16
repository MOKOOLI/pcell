import { NextResponse } from "next/server";

export const dynamic = "force-static";
const spec = {
  openapi: "3.1.0",
  info: { title: "PCELL Developer API", version: "1.0.0", description: "Read-only access to PCELL's indexed cell and gene therapy intelligence. Records retain source URLs and provenance fields when available." },
  servers: [{ url: "https://pcell-app.vercel.app/api/v1" }],
  security: [{ bearerAuth: [] }],
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "PCELL API key" } } },
  paths: Object.fromEntries(["companies", "clinical-trials", "patents", "funding", "events", "news", "therapies"].map(resource => ["/" + resource, {
    get: { summary: "List " + resource, parameters: [
      { name: "q", in: "query", schema: { type: "string" } },
      { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 25 } },
      { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
      { name: "phase", in: "query", schema: { type: "string" } },
      { name: "company", in: "query", schema: { type: "string" } }
    ], responses: { "200": { description: "Paginated source records" }, "401": { description: "Missing or invalid API key" }, "403": { description: "Scope not allowed" }, "429": { description: "Daily quota exceeded" } } }
  }]))
};
export async function GET() { return NextResponse.json(spec, { headers: { "Cache-Control": "public, max-age=3600" } }); }
