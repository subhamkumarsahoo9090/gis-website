import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { TrenchDepthView } from "@/components/TrenchDepthView";

export default async function TrenchDepthPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-gray-500">Loading depth profile…</div>}>
        <TrenchDepthView trenchId={id} />
      </Suspense>
    </AppShell>
  );
}
