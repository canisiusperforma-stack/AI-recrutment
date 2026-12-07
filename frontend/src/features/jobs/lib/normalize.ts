import type { DemoJob } from "@/lib/demo-data";
import type { ApiJob } from "../types";

const COLORS = [
  "from-violet-500 to-indigo-500",
  "from-cyan-500 to-blue-600",
  "from-amber-500 to-orange-600",
  "from-pink-500 to-rose-600",
  "from-emerald-500 to-teal-600",
  "from-sky-500 to-indigo-600",
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string | null): string {
  if (!value) return "À l'instant";
  // Date fixe : évite `Date.now()` pendant le prérendu (Cache Components).
  return new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function toDemoJob(job: ApiJob, index = 0): DemoJob {
  const salary = job.salary;
  const salaryText =
    salary.min && salary.max
      ? `${Math.round(salary.min / 1000)}–${Math.round(salary.max / 1000)} k€`
      : salary.min
        ? `À partir de ${Math.round(salary.min / 1000)} k€`
        : "Selon profil";

  return {
    id: job.slug,
    title: job.title,
    company: job.company_name,
    logo: initials(job.company_name) || "AI",
    color: COLORS[index % COLORS.length],
    location: job.location,
    remote: job.remote,
    type: job.employment_type,
    salary: salaryText,
    tags: job.required_skills.slice(0, 3),
    posted: formatDate(job.published_at),
    match: undefined,
    saved: job.saved,
    description: job.description,
  };
}
