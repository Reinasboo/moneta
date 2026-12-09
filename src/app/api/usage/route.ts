import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const workspaceId =
    new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(workspaceId))
    return NextResponse.json({ error: "Choose a workspace." }, { status: 400 });
  const [{ data: usage, error }, { data: jobs, error: jobError }] =
    await Promise.all([
      auth.supabase
        .from("api_usage")
        .select("capability,request_count,credits,observed_at")
        .eq("workspace_id", workspaceId)
        .gte("observed_at", new Date(Date.now() - 86400000).toISOString())
        .limit(1000),
      auth.supabase
        .from("ingestion_jobs")
        .select("id,status,attempts,error,created_at,completed_at")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
  if (error || jobError)
    return NextResponse.json(
      { error: "Data status could not be loaded." },
      { status: 503 },
    );
  return NextResponse.json(
    {
      requests: (usage ?? []).reduce((sum, row) => sum + row.request_count, 0),
      credits: (usage ?? []).some((row) => row.credits !== null)
        ? (usage ?? []).reduce((sum, row) => sum + (row.credits ?? 0), 0)
        : null,
      jobs: jobs ?? [],
      period: "last 24 hours",
      sampleLimit: 1000,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
