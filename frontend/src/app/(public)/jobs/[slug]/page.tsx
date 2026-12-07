import { Suspense } from "react";
import { LoadingState } from "@/components/ui/loading-state";
import { JobDetailView } from "@/features/jobs/components/job-detail-view";

async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <JobDetailView slug={slug} />;
}

export default function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<LoadingState label="Chargement de l'offre..." />}>
      <Detail params={params} />
    </Suspense>
  );
}
