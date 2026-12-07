import { Suspense } from "react";
import { LoadingState } from "@/components/ui/loading-state";
import { ApplyForm } from "@/features/applications/components/apply-form";

async function Apply({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ApplyForm slug={slug} />;
}

export default function ApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<LoadingState label="Préparation du formulaire..." />}>
      <Apply params={params} />
    </Suspense>
  );
}
