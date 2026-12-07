import { JobSearch } from "@/features/jobs/components/job-search";

export default function CandidateJobsPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Opportunités</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Offres disponibles</h1>
        <p className="mt-2 text-sm text-muted">Recherchez et filtrez les offres qui correspondent à votre profil.</p>
      </div>
      <JobSearch />
    </div>
  );
}
