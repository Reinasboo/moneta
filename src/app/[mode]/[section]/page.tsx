import { notFound } from "next/navigation";
import Dashboard from "../../components/dashboard";
import { navigationFor } from "@/lib/navigation";

export default async function DashboardPage({ params, searchParams }: { params: Promise<{ mode: string; section: string }>; searchParams: Promise<{ asset?: string }> }) {
  const { mode, section } = await params;
  if (mode !== "personal" && mode !== "business") notFound();
  const item = navigationFor(mode).find(item => item.slug === section);
  if (!item) notFound();
  const { asset } = await searchParams;
  return <Dashboard initialPage={item.name} initialMode={mode} initialAsset={typeof asset === "string" && asset.length < 100 ? asset : undefined} />;
}
