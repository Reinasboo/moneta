import { NextResponse } from "next/server";
import { resolveAiModel } from "@/lib/ai/models";

export const runtime = "nodejs";
export async function GET() {
  return NextResponse.json({ available: Boolean(resolveAiModel()) }, { headers: { "Cache-Control": "no-store" } });
}
