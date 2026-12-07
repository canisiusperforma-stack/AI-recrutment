import { FadeIn } from "@/components/motion/fade-in";
import { JobSearch } from "@/features/jobs/components/job-search";

export const metadata = { title: "Offres d'emploi — AI Recruitment Platform" };

export default function JobsPage() {
  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <FadeIn className="mb-10 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Espace public</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Explorez les opportunités</h1>
          <p className="mt-4 text-muted">Trouvez le poste qui correspond à vos ambitions, parmi des offres sélectionnées avec soin.</p>
        </FadeIn>
        <JobSearch />
      </div>
    </main>
  );
}
