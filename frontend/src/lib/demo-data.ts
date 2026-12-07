/** Données de démonstration : les écrans sont prêts à recevoir les réponses API. */

export interface DemoJob {
  id: string;
  title: string;
  company: string;
  logo: string;
  color: string;
  location: string;
  remote: boolean;
  type: string;
  salary: string;
  tags: string[];
  posted: string;
  match?: number;
  saved?: boolean;
  description: string;
}

export const jobs: DemoJob[] = [
  {
    id: "j1",
    title: "Senior Product Designer",
    company: "Nova Labs",
    logo: "NL",
    color: "from-violet-500 to-indigo-500",
    location: "Paris, France",
    remote: true,
    type: "CDI",
    salary: "65–80 k€",
    tags: ["Design Systems", "Figma", "SaaS"],
    posted: "Il y a 2 h",
    match: 94,
    description: "Concevez des expériences produit mémorables pour une plateforme SaaS en forte croissance.",
  },
  {
    id: "j2",
    title: "Ingénieur IA — RAG & Agents",
    company: "Orbis AI",
    logo: "OA",
    color: "from-cyan-500 to-blue-600",
    location: "Lyon, France",
    remote: true,
    type: "CDI",
    salary: "70–90 k€",
    tags: ["LangChain", "Python", "LLM"],
    posted: "Il y a 5 h",
    match: 91,
    description: "Construisez des agents intelligents et des pipelines RAG pour des cas d'usage métier.",
  },
  {
    id: "j3",
    title: "Product Manager — Growth",
    company: "Halo",
    logo: "HA",
    color: "from-amber-500 to-orange-600",
    location: "Lille, France",
    remote: false,
    type: "CDI",
    salary: "58–72 k€",
    tags: ["Growth", "Analytics", "B2B"],
    posted: "Hier",
    match: 87,
    description: "Pilotez la stratégie de croissance et l'expérimentation sur l'ensemble du funnel.",
  },
  {
    id: "j4",
    title: "Développeuse Full Stack",
    company: "Studio Pixel",
    logo: "SP",
    color: "from-pink-500 to-rose-600",
    location: "Nantes, France",
    remote: true,
    type: "CDD",
    salary: "45–58 k€",
    tags: ["Next.js", "FastAPI", "MongoDB"],
    posted: "Hier",
    match: 85,
    description: "Rejoignez une équipe produit agile et construisez des interfaces à fort impact.",
  },
  {
    id: "j5",
    title: "Responsable Talent Acquisition",
    company: "Northwind",
    logo: "NW",
    color: "from-emerald-500 to-teal-600",
    location: "Paris, France",
    remote: false,
    type: "CDI",
    salary: "60–75 k€",
    tags: ["Recrutement", "Employer Brand"],
    posted: "Il y a 2 j",
    match: 79,
    description: "Structurez la stratégie de recrutement et l'expérience candidat de bout en bout.",
  },
  {
    id: "j6",
    title: "Data Analyst — People Analytics",
    company: "Metricly",
    logo: "ME",
    color: "from-sky-500 to-indigo-600",
    location: "Toulouse, France",
    remote: true,
    type: "CDI",
    salary: "48–62 k€",
    tags: ["SQL", "Python", "Dashboards"],
    posted: "Il y a 3 j",
    match: 76,
    description: "Transformez les données RH en décisions concrètes grâce à des tableaux de bord clairs.",
  },
];

export type ApplicationStage = "NOUVEAU" | "PRÉSÉLECTION" | "ENTRETIEN" | "ÉVALUATION" | "OFFRE";

export interface DemoApplication {
  id: string;
  job: string;
  company: string;
  logo: string;
  color: string;
  stage: ApplicationStage;
  date: string;
  score: number;
}

export const applications: DemoApplication[] = [
  { id: "a1", job: "Senior Product Designer", company: "Nova Labs", logo: "NL", color: "from-violet-500 to-indigo-500", stage: "ENTRETIEN", date: "04 déc. 2026", score: 94 },
  { id: "a2", job: "Ingénieur IA — RAG & Agents", company: "Orbis AI", logo: "OA", color: "from-cyan-500 to-blue-600", stage: "PRÉSÉLECTION", date: "02 déc. 2026", score: 91 },
  { id: "a3", job: "Product Manager — Growth", company: "Halo", logo: "HA", color: "from-amber-500 to-orange-600", stage: "NOUVEAU", date: "30 nov. 2026", score: 87 },
  { id: "a4", job: "Développeuse Full Stack", company: "Studio Pixel", logo: "SP", color: "from-pink-500 to-rose-600", stage: "ÉVALUATION", date: "28 nov. 2026", score: 85 },
  { id: "a5", job: "Data Analyst", company: "Metricly", logo: "ME", color: "from-sky-500 to-indigo-600", stage: "OFFRE", date: "24 nov. 2026", score: 82 },
];

export interface DemoCandidate {
  id: string;
  name: string;
  initials: string;
  role: string;
  location: string;
  skills: string[];
  score: number;
  stage: ApplicationStage;
  color: string;
}

export const candidates: DemoCandidate[] = [
  { id: "c1", name: "Camille Moreau", initials: "CM", role: "Product Designer senior", location: "Paris", skills: ["Figma", "Design Systems", "UX Research"], score: 96, stage: "ENTRETIEN", color: "from-violet-500 to-indigo-500" },
  { id: "c2", name: "Yanis Bernier", initials: "YB", role: "Ingénieur IA", location: "Lyon", skills: ["Python", "RAG", "LangChain"], score: 93, stage: "PRÉSÉLECTION", color: "from-cyan-500 to-blue-600" },
  { id: "c3", name: "Léa Fontaine", initials: "LF", role: "Product Manager", location: "Lille", skills: ["Growth", "SQL", "B2B"], score: 89, stage: "NOUVEAU", color: "from-amber-500 to-orange-600" },
  { id: "c4", name: "Sofiane Kaci", initials: "SK", role: "Full Stack Developer", location: "Nantes", skills: ["Next.js", "FastAPI", "Docker"], score: 86, stage: "ÉVALUATION", color: "from-pink-500 to-rose-600" },
  { id: "c5", name: "Julie Perrin", initials: "JP", role: "Data Analyst", location: "Toulouse", skills: ["Python", "Power BI", "SQL"], score: 81, stage: "OFFRE", color: "from-emerald-500 to-teal-600" },
];

export interface DemoMessage {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
  read?: boolean;
  attachment?: { name: string; size: string };
}

export interface DemoConversation {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: string;
  online: boolean;
  unread: number;
  last: string;
  time: string;
  messages: DemoMessage[];
}

export const conversations: DemoConversation[] = [
  {
    id: "cv1", name: "Camille Moreau", initials: "CM", color: "from-violet-500 to-indigo-500", role: "Product Designer", online: true, unread: 2, last: "Merci, je regarde votre offre !", time: "10:42",
    messages: [
      { id: "m1", from: "them", text: "Bonjour ! Je suis très intéressée par le poste de Product Designer.", time: "10:31" },
      { id: "m2", from: "me", text: "Bonjour Camille, ravi de vous lire. Votre profil correspond parfaitement à nos besoins.", time: "10:35", read: true },
      { id: "m3", from: "them", text: "Merci, je regarde votre offre !", time: "10:42" },
    ],
  },
  {
    id: "cv2", name: "Yanis Bernier", initials: "YB", color: "from-cyan-500 to-blue-600", role: "Ingénieur IA", online: true, unread: 0, last: "J'ai joint mon CV mis à jour.", time: "09:18",
    messages: [
      { id: "m4", from: "them", text: "Bonjour, voici mon CV à jour.", time: "09:10", attachment: { name: "CV_Yanis_Bernier.pdf", size: "248 Ko" } },
      { id: "m5", from: "me", text: "Parfait, merci Yanis ! Je reviens vers vous après revue de l'équipe.", time: "09:18", read: true },
    ],
  },
  {
    id: "cv3", name: "Léa Fontaine", initials: "LF", color: "from-amber-500 to-orange-600", role: "Product Manager", online: false, unread: 0, last: "À bientôt pour l'entretien.", time: "Hier",
    messages: [{ id: "m6", from: "them", text: "À bientôt pour l'entretien.", time: "Hier 17:04", read: true }],
  },
  {
    id: "cv4", name: "Sofiane Kaci", initials: "SK", color: "from-pink-500 to-rose-600", role: "Développeur Full Stack", online: false, unread: 1, last: "Est-ce possible de démarrer en septembre ?", time: "Hier",
    messages: [{ id: "m7", from: "them", text: "Est-ce possible de démarrer en septembre ?", time: "Hier 15:22" }],
  },
];

export const notifications = [
  { id: "n1", title: "Nouveau candidat présélectionné", body: "Camille Moreau — Senior Product Designer", time: "Il y a 12 min", tone: "primary" as const, unread: true },
  { id: "n2", title: "Entretien confirmé", body: "Demain à 10:00 avec Yanis Bernier", time: "Il y a 1 h", tone: "success" as const, unread: true },
  { id: "n3", title: "Rapport IA disponible", body: "Synthèse du pipeline de recrutement", time: "Il y a 3 h", tone: "info" as const, unread: false },
  { id: "n4", title: "Nouveau message", body: "Léa Fontaine vous a écrit", time: "Hier", tone: "warning" as const, unread: false },
];

export const activityLogs = [
  { id: "l1", actor: "admin@novalabs.io", action: "user.role_change", target: "rh.martin@novalabs.io", time: "10:42", tone: "primary" as const },
  { id: "l2", actor: "rh.martin@novalabs.io", action: "application.shortlist", target: "Camille Moreau", time: "10:31", tone: "success" as const },
  { id: "l3", actor: "system", action: "matching.completed", target: "Offre #J-1042", time: "09:58", tone: "info" as const },
  { id: "l4", actor: "admin@novalabs.io", action: "settings.update", target: "Seuil de matching = 75%", time: "Hier", tone: "warning" as const },
];
