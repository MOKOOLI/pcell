import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getMemberSession } from "@/lib/auth/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_048;

export async function POST(req: NextRequest) {
  const session = await getMemberSession();
  const user = session?.user as ({ id?: string; email?: string; emailVerified?: boolean } | undefined);

  if (!user?.id || !user.email || user.emailVerified !== true) {
    return NextResponse.json({ error: "A verified member account is required." }, { status: 401 });
  }
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (Number(req.headers.get("content-length") || "0") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Profile linking is not configured." }, { status: 503 });
  }

  try {
    const body: unknown = await readLimitedJsonBody(req, MAX_BODY_BYTES);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const sql = neon(process.env.DATABASE_URL);
    const candidate = await sql`SELECT id FROM pcell_scientist_profiles
      WHERE lower(contact_email)=lower(${user.email}) AND verification_status='verified'
        AND (auth_user_id IS NULL OR auth_user_id=${user.id})
      ORDER BY created_at DESC LIMIT 1`;

    if (!candidate.length) {
      return NextResponse.json({ error: "No editorially verified profile matches this verified account email yet. A pending submission must be reviewed first." }, { status: 404 });
    }

    const rows = await sql`UPDATE pcell_scientist_profiles SET auth_user_id=${user.id},updated_at=now()
      WHERE id=${Number(candidate[0].id)} AND lower(contact_email)=lower(${user.email})
        AND (auth_user_id IS NULL OR auth_user_id=${user.id}) RETURNING id`;

    if (!rows.length) {
      return NextResponse.json({ error: "No matching profile can be linked. The account email must match the submitted profile email." }, { status: 404 });
    }
    return NextResponse.json({ linked: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Profile account link failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Could not link profile." }, { status: 503 });
  }
}
