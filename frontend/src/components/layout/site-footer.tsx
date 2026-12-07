import Link from "next/link";
import { Sparkles } from "lucide-react";

const columns = [
  { title: "Plateforme", links: ["Offres d'emploi", "Espace candidat", "Espace RH", "Assistant IA"] },
  { title: "Entreprise", links: ["À propos", "Nos clients", "Carrières", "Contact"] },
  { title: "Ressources", links: ["Centre d'aide", "Confidentialité", "Conditions", "Statut"] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5 font-semibold">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              AI Recruitment
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              La plateforme intelligente qui rapproche les bons talents des bonnes équipes.
            </p>
            <div className="flex gap-2">
              {["in", "X", "◎"].map((item) => (
                <span key={item} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-xs text-muted">
                  {item}
                </span>
              ))}
            </div>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="mb-4 text-sm font-semibold">{column.title}</p>
              <ul className="space-y-3 text-sm text-muted">
                {column.links.map((link) => (
                  <li key={link}>
                    <Link href="/" className="transition-colors hover:text-primary">{link}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="hairline my-10" />
        <p className="text-center text-xs text-muted">
          © AI Recruitment Platform · Conçu pour une expérience de recrutement remarquable.
        </p>
      </div>
    </footer>
  );
}
