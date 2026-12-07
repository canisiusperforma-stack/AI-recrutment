"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, BadgeCheck, Bot, BrainCircuit, Building2, Calendar, CheckCircle2,
  ChevronDown, FileSearch, MapPin, MessageCircle, Play, Search, ShieldCheck,
  Sparkles, Star, Users, Video, Workflow,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion/fade-in";
import { SectionHeading } from "@/components/shared/section-heading";
import { AnimatedCounter } from "@/components/motion/animated-counter";
import { JobCard } from "@/features/jobs/components/job-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CompanyLogo } from "@/components/shared/company-logo";
import { jobs as demoJobs } from "@/lib/demo-data";
import { usePublicJobs } from "@/features/jobs/hooks/useJobs";

const features = [
  { icon: BrainCircuit, title: "Matching intelligent", text: "Un score explicable basé sur les compétences, l'expérience et la pertinence du profil.", image: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1200&q=80" },
  { icon: Bot, title: "Assistant IA", text: "Un copilote qui aide candidats et recruteurs à agir plus vite, avec contexte et contrôle humain.", image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?auto=format&fit=crop&w=1200&q=80" },
  { icon: MessageCircle, title: "Messagerie & appels", text: "Discutez, partagez des fichiers et lancez des appels audio/vidéo sans quitter la plateforme.", image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1200&q=80" },
  { icon: ShieldCheck, title: "Sécurité & confiance", text: "Rôles, permissions, sessions sécurisées et contrôle des accès dès la conception.", image: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80" },
];

const steps = [
  { icon: Users, title: "Créez votre profil", text: "Candidat ou recruteur, configurez un espace clair en quelques minutes." },
  { icon: FileSearch, title: "Postulez ou publiez", text: "Déposez un CV, découvrez des offres, ou publiez vos besoins de recrutement." },
  { icon: BrainCircuit, title: "Laissez l'IA aider", text: "Matching, analyse de CV et assistant intelligent pour gagner du temps." },
  { icon: Calendar, title: "Échangez et décidez", text: "Messagerie, appels vidéo et suivi de candidatures jusqu'à la décision." },
];

const testimonials = [
  { name: "Sophie Laurent", role: "Head of People, Nova Labs", initials: "SL", text: "Nous avons réduit notre temps de recrutement. Le suivi des candidatures est clair et l'équipe gagne un temps énorme.", color: "from-violet-500 to-indigo-500" },
  { name: "Mehdi Bakri", role: "Candidat, Ingénieur Full Stack", initials: "MB", text: "L'expérience est fluide : profil, candidature, messages, tout est au même endroit. J'ai enfin une vraie visibilité.", color: "from-cyan-500 to-blue-600" },
  { name: "Claire Dumas", role: "Talent Partner, Halo", initials: "CD", text: "Le pipeline, les entretiens et la messagerie intégrée ont transformé notre quotidien RH.", color: "from-amber-500 to-orange-600" },
];

const faqs = [
  { q: "La plateforme est-elle adaptée aux candidats et aux recruteurs ?", a: "Oui. Les candidats peuvent créer un profil, postuler, suivre leurs candidatures et échanger avec les recruteurs. Les RH gèrent les offres, le pipeline, les entretiens et la communication." },
  { q: "L'IA prend-elle les décisions à la place des recruteurs ?", a: "Non. L'IA aide à analyser, classer et recommander. Les décisions finales restent humaines et traçables." },
  { q: "Peut-on échanger directement sur la plateforme ?", a: "Oui. La messagerie temps réel, le partage de fichiers, les messages vocaux et les appels audio/vidéo sont intégrés." },
  { q: "Les données sont-elles sécurisées ?", a: "La plateforme applique des contrôles d'accès par rôle, des sessions sécurisées et des vérifications côté backend." },
];

export default function HomePage() {
  const { data: remoteJobs } = usePublicJobs({ page: 1, page_size: 6 });
  const jobs = remoteJobs?.length ? remoteJobs : demoJobs;
  const [activeFeature, setActiveFeature] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <main className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-[92vh] bg-slate-950 text-white">
        <div className="absolute inset-0">
          <motion.img
            src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1800&q=80"
            alt="?quipe de recrutement"
            className="h-full w-full object-cover opacity-30"
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
            transition={{ duration: 8, ease: "easeOut" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-slate-950" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.35),transparent_40%)]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pt-28">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Badge tone="primary" className="mb-6 border border-white/10 bg-white/10 px-4 py-1.5 text-white">
              <Sparkles className="mr-2 h-3.5 w-3.5" /> La plateforme de recrutement nouvelle génération
            </Badge>
            <h1 className="max-w-4xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Recruter mieux.
              <span className="block bg-gradient-to-r from-violet-300 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">Postuler plus intelligemment.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              AI Recruitment réunit offres d&apos;emploi, candidatures, matching IA, messagerie temps réel et appels vidéo dans une expérience moderne, fluide et humaine.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={buttonClasses("gradient", "lg")}>Créer un compte <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/jobs" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-medium text-white backdrop-blur transition hover:bg-white/10">
                Explorer les offres
              </Link>
              <a href="#demo" className="inline-flex h-12 items-center gap-2 rounded-xl px-4 text-sm font-medium text-white/80 transition hover:text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"><Play className="h-4 w-4 fill-current" /></span>
                Voir la démo
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              {["Matching IA explicable", "Messagerie temps réel", "Appels audio & vidéo", "Suivi des candidatures"].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />{item}</span>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }} className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-violet-500/20 to-cyan-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 p-3 shadow-2xl backdrop-blur">
              <div className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-slate-900">
                <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-3 text-xs text-white/50">AI Recruitment Platform</span>
                </div>
                <img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1400&q=80" alt="Équipe en réunion de recrutement" className="h-[360px] w-full object-cover opacity-90" />
              </div>
              <div className="absolute bottom-8 left-8 right-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4 backdrop-blur">
                  <p className="text-xs text-white/60">Score de matching</p>
                  <p className="mt-1 text-2xl font-semibold text-emerald-300">92%</p>
                  <p className="mt-1 text-xs text-white/60">Profil très compatible avec le poste</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4 backdrop-blur">
                  <p className="text-xs text-white/60">Pipeline recrutement</p>
                  <p className="mt-1 text-sm font-medium">12 candidats • 4 entretiens planifiés</p>
                  <div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 w-[68%] rounded-full bg-gradient-to-r from-violet-400 to-cyan-400" /></div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 lg:grid-cols-4">
          {[
            { value: 1240, suffix: "+", label: "Offres publiées" },
            { value: 4800, suffix: "+", label: "Candidatures suivies" },
            { value: 96, suffix: "%", label: "Satisfaction utilisateurs" },
            { value: 24, suffix: "h", label: "Pour gagner en visibilité" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl p-4 text-center">
              <p className="text-3xl font-semibold tracking-tight"><AnimatedCounter value={stat.value} suffix={stat.suffix} /></p>
              <p className="mt-1 text-sm text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SEARCH */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6">
          <div className="grid gap-3 lg:grid-cols-[1fr_260px_auto] lg:items-end">
            <div>
              <p className="mb-2 text-sm font-medium">Trouvez votre prochaine opportunité</p>
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-4">
                <Search className="h-4 w-4 text-muted" />
                <Input className="h-12 border-0 bg-transparent px-0 shadow-none focus:ring-0" placeholder="Poste, compétence, mot-clé..." aria-label="Rechercher un emploi" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Localisation</p>
              <div className="flex h-12 items-center gap-2 rounded-2xl border border-border bg-background px-4 text-sm text-muted">
                <MapPin className="h-4 w-4" /> Maroc / Remote
              </div>
            </div>
            <Link href="/jobs" className={buttonClasses("gradient", "lg")}>Rechercher <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading eyebrow="Comment ça marche" title="Un parcours simple, du premier clic à l'embauche" description="Une expérience pensée pour être rapide, claire et professionnelle." />
        <Stagger className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, i) => (
            <StaggerItem key={step.title}>
              <div className="relative h-full rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary"><step.icon className="h-5 w-5" /></div>
                  <span className="text-3xl font-semibold text-primary/15">0{i + 1}</span>
                </div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* FEATURE SHOWCASE */}
      <section id="features" className="border-y border-border bg-surface/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Fonctionnalités" title="Une plateforme complète, vraiment utile" description="Chaque fonctionnalité est conçue pour simplifier le recrutement, pas pour le compliquer." />
          <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className="space-y-3">
              {features.map((feature, index) => (
                <button key={feature.title} onClick={() => setActiveFeature(index)} className={`w-full rounded-2xl border p-5 text-left transition-all ${activeFeature === index ? "border-primary/30 bg-primary-soft/50 shadow-sm" : "border-border bg-surface hover:border-primary/20"}`}>
                  <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${activeFeature === index ? "bg-primary text-white" : "bg-primary-soft text-primary"}`}>
                      <feature.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{feature.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{feature.text}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <div className="relative overflow-hidden rounded-3xl border border-border bg-slate-950 shadow-xl">
              <AnimatePresence mode="wait">
                <motion.img key={activeFeature} initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} src={features[activeFeature].image} alt={features[activeFeature].title} className="h-[480px] w-full object-cover opacity-85" />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/10 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
                <Badge tone="primary" className="bg-white/10 text-white border-white/10">AI Recruitment</Badge>
                <h3 className="mt-3 text-2xl font-semibold text-white">{features[activeFeature].title}</h3>
                <p className="mt-2 max-w-xl text-sm text-white/75">{features[activeFeature].text}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO / VIDEO */}
      <section id="demo" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <FadeIn>
            <SectionHeading align="left" eyebrow="Voir la plateforme en action" title="Une expérience conçue comme un vrai produit SaaS" description="De la découverte d'offre à l'entretien, chaque écran est pensé pour être rapide, moderne et agréable." />
            <div className="mt-8 space-y-4">
              {[
                { icon: Workflow, text: "Pipeline de candidature clair et suivi en temps réel." },
                { icon: Video, text: "Appels audio/vidéo intégrés pour les entretiens à distance." },
                { icon: BadgeCheck, text: "Profils enrichis, vérification et expérience de confiance." },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><item.icon className="h-4 w-4" /></div>
                  <p className="text-sm leading-relaxed text-muted">{item.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex gap-3">
              <Link href="/register" className={buttonClasses("gradient", "md")}>Commencer maintenant</Link>
              <Link href="/jobs" className={buttonClasses("outline", "md")}>Voir les offres</Link>
            </div>
          </FadeIn>
          <FadeIn delay={0.1}>
            <div className="overflow-hidden rounded-3xl border border-border bg-slate-950 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /></div>
                <span className="text-xs text-white/50">Aper?u produit</span>
              </div>
              <div className="relative">
                <img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=80" alt="Aper?u de la plateforme" className="h-[420px] w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "Candidatures", value: "Suivi en temps r?el" },
                    { label: "Messagerie", value: "Chat + appels" },
                    { label: "IA", value: "Matching explicable" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-white/10 bg-slate-950/70 p-3 backdrop-blur">
                      <p className="text-[11px] text-white/60">{item.label}</p>
                      <p className="mt-1 text-xs font-medium text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ROLES */}
      <section className="border-y border-border bg-surface/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Pour chaque profil" title="Une expérience adaptée aux candidats et aux recruteurs" />
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
              <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80" alt="Candidats en collaboration" className="h-64 w-full object-cover" />
              <div className="p-7">
                <Badge tone="primary">Candidats</Badge>
                <h3 className="mt-4 text-2xl font-semibold">Trouvez un poste qui vous correspond vraiment</h3>
                <ul className="mt-5 space-y-3 text-sm text-muted">
                  {["Profil professionnel enrichi", "Candidature simple avec CV", "Suivi en temps réel des statuts", "Messagerie directe avec les recruteurs"].map((t) => (
                    <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
                  ))}
                </ul>
                <Link href="/register" className={buttonClasses("gradient", "md", "mt-6")}>Créer mon profil candidat</Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
              <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80" alt="Équipe RH en réunion" className="h-64 w-full object-cover" />
              <div className="p-7">
                <Badge tone="primary">Recruteurs / RH</Badge>
                <h3 className="mt-4 text-2xl font-semibold">Pilotez vos recrutements avec clarté</h3>
                <ul className="mt-5 space-y-3 text-sm text-muted">
                  {["Publication et gestion des offres", "Pipeline de candidatures visuel", "Analyse CV et score IA explicable", "Entretiens, messages et appels intégrés"].map((t) => (
                    <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
                  ))}
                </ul>
                <Link href="/login" className={buttonClasses("outline", "md", "mt-6")}>Accéder à l&apos;espace RH</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* JOBS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading align="left" eyebrow="Offres à la une" title="Des opportunités prêtes à être saisies" description="Découvrez des postes publiés par des équipes qui recrutent activement." />
          <Link href="/jobs" className={buttonClasses("outline", "sm")}>Voir toutes les offres <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.slice(0, 3).map((job, index) => (
            <JobCard key={job.id} job={job} index={index} />
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="border-y border-border bg-surface/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Ils nous font confiance" title="Une expérience qui fait la différence" />
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {testimonials.map((item, index) => (
              <motion.figure key={item.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }} className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div className="flex gap-1 text-amber-400">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}</div>
                <blockquote className="mt-4 text-sm leading-relaxed text-foreground/90">“{item.text}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <CompanyLogo initials={item.initials} color={item.color} size="sm" />
                  <div><p className="text-xs font-semibold">{item.name}</p><p className="text-[11px] text-muted">{item.role}</p></div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
        <SectionHeading eyebrow="FAQ" title="Questions fréquentes" description="Tout ce qu’il faut savoir avant de commencer." />
        <div className="mt-10 space-y-3">
          {faqs.map((faq, i) => {
            const open = openFaq === i;
            return (
              <div key={faq.q} className="rounded-2xl border border-border bg-surface">
                <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left" onClick={() => setOpenFaq(open ? null : i)}>
                  <span className="text-sm font-medium">{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-8 py-14 text-white sm:px-14">
          <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80" alt="Bureau moderne" className="absolute inset-0 h-full w-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-r from-violet-950/90 via-slate-950/85 to-indigo-950/80" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-violet-300">Prêt à commencer ?</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Donnez à vos recrutements une longueur d’avance.</h2>
              <p className="mt-4 max-w-2xl text-white/75">Créez votre compte, publiez une offre ou postulez dès aujourd’hui sur une plateforme pensée pour la performance et l’humain.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={buttonClasses("gradient", "lg")}>Créer un compte gratuit</Link>
              <Link href="/jobs" className="inline-flex h-12 items-center rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-medium text-white hover:bg-white/10">Explorer les offres</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
