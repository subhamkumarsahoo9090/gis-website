import { AppShell } from "@/components/AppShell";
import { TrenchDepthView } from "@/components/TrenchDepthView";

export default async function TrenchDepthPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <TrenchDepthView trenchId={id} />
    </AppShell>
  );
}
