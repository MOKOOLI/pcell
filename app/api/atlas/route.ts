import { NextResponse } from "next/server";
import { getGlobalAtlasSnapshot } from "@/lib/atlas";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getGlobalAtlasSnapshot();
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
