import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

function unavailable() {
  return NextResponse.json({ error: "Member authentication is not configured for this deployment." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.GET(request) : unavailable();
}
export async function POST(request: Request) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.POST(request) : unavailable();
}
export async function PUT(request: Request) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.PUT(request) : unavailable();
}
export async function PATCH(request: Request) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.PATCH(request) : unavailable();
}
export async function DELETE(request: Request) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.DELETE(request) : unavailable();
}
