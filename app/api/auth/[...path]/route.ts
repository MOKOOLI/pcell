import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

type AuthRouteContext = {
  params: Promise<{ path: string[] }>;
};

function unavailable() {
  return NextResponse.json(
    { error: "Member authentication is not configured for this deployment." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request, context: AuthRouteContext) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.GET(request, context) : unavailable();
}

export async function POST(request: Request, context: AuthRouteContext) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.POST(request, context) : unavailable();
}

export async function PUT(request: Request, context: AuthRouteContext) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.PUT(request, context) : unavailable();
}

export async function PATCH(request: Request, context: AuthRouteContext) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.PATCH(request, context) : unavailable();
}

export async function DELETE(request: Request, context: AuthRouteContext) {
  const handlers = getAuth()?.handler();
  return handlers ? handlers.DELETE(request, context) : unavailable();
}
