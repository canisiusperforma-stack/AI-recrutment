"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { CardSkeleton } from "@/components/ui/skeleton";
import { usePublicJobs } from "../hooks/useJobs";
import { JobCard } from "./job-card";

const types = ["Tous", "CDI", "CDD", "STAGE", "ALTERNANCE", "FREELANCE"] as const;
const locations = ["Partout", "Paris", "Lyon", "Nantes", "Télétravail"] as const;

export function JobSearch() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof types)[number]>("Tous");
  const [location, setLocation] = useState<(typeof locations)[number]>("Partout");
  const [remoteOnly, setRemoteOnly] = useState(false);

  const filters = {
    q: query || undefined,
    employment_type: type === "Tous" ? undefined : type,
    location: location === "Partout" || location === "Télétravail" ? undefined : location,
    remote: location === "Télétravail" ? true : remoteOnly || undefined,
    page: 1,
    page_size: 20,
  };
  const jobsQuery = usePublicJobs(filters);
  const results = jobsQuery.data ?? [];

  const reset = () => {
    setQuery("");
    setType("Tous");
    setLocation("Partout");
    setRemoteOnly(false);
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass sticky top-[76px] z-20 space-y-4 rounded-2xl border border-border p-4 shadow-sm"
      >
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-surface/70 px-3">
            <Search className="h-4 w-4 text-muted" />
            <Input
              className="h-10 border-0 bg-transparent px-0 shadow-none focus:ring-0"
              placeholder="Métier, compétence ou entreprise"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Rechercher une offre"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Effacer la recherche">
                <X className="h-4 w-4 text-muted" />
              </button>
            )}
          </div>
          <Button variant="gradient" onClick={() => void jobsQuery.refetch()} className="md:w-auto">
            <Search className="h-4 w-4" /> Rechercher
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted" />
          {types.slice(0, 4).map((item) => (
            <button
              key={item}
              onClick={() => setType(item)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                type === item ? "bg-primary text-white" : "bg-surface-muted text-muted hover:text-foreground"
              }`}
            >
              {item}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-border" />
          <div className="flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5" />
            <select
              value={location}
              onChange={(event) => setLocation(event.target.value as (typeof locations)[number])}
              className="bg-transparent text-xs outline-none"
              aria-label="Filtrer par localisation"
            >
              {locations.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <button
            onClick={() => setRemoteOnly((value) => !value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              remoteOnly ? "bg-accent/15 text-accent" : "bg-surface-muted text-muted"
            }`}
          >
            Télétravail
          </button>
          {(query || type !== "Tous" || location !== "Partout" || remoteOnly) && (
            <button onClick={reset} className="ml-auto text-xs font-medium text-primary hover:underline">
              Réinitialiser
            </button>
          )}
        </div>
      </motion.div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-muted"><strong className="text-foreground">{results.length}</strong> offres disponibles</p>
        <Badge tone="outline">Mise à jour en temps réel</Badge>
      </div>

      <AnimatePresence mode="wait">
        {jobsQuery.isPending ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => <CardSkeleton key={index} />)}
          </motion.div>
        ) : results.length ? (
          <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {results.map((job, index) => <JobCard key={`${job.id}-${index}`} job={job} index={index} />)}
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
            <EmptyState
              title="Aucune offre ne correspond"
              description="Essayez d'élargir vos filtres ou de modifier votre recherche."
              action={<Button variant="outline" onClick={reset} className="mt-3">Réinitialiser les filtres</Button>}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
