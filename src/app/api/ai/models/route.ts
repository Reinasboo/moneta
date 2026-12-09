import { NextResponse } from "next/server";
import { publicAiModels } from "@/lib/ai/models";

export const runtime = "nodejs";
export async function GET() {
  return NextResponse.json({ data: publicAiModels(), defaultModel: process.env.MONETA_AI_DEFAULT_MODEL ?? null, policyVersion: "moneta-ai-policy-v1" }, { headers: { "Cache-Control": "no-store" } });
}
