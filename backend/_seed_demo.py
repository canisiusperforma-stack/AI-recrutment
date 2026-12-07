import asyncio
from datetime import timedelta
from app.core.database import connect_to_mongo, close_mongo
from app.core.security import hash_password
from app.core.constants import Role, UserStatus, JobStatus, EmploymentType, ApplicationStatus, DocumentType
from app.models import utcnow
from app.models.user import User
from app.models.candidate import Candidate
from app.models.category import Category
from app.models.department import Department
from app.models.job import Job, SalaryRange
from app.models.document import Document
from app.models.application import Application, TimelineEvent
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.notification import Notification
from app.repositories.conversation_repo import participant_key
from app.modules.storage.s3_client import store

PASSWORD = "Demo1234!"

USERS = [
    {"email":"admin@airecruitment.local","role":Role.ADMIN,"first":"Admin","last":"Plateforme","headline":"Administrateur plateforme","location":"Casablanca, Maroc"},
    {"email":"rh@airecruitment.local","role":Role.RH,"first":"Sara","last":"Benali","headline":"Responsable RH","location":"Casablanca, Maroc"},
    {"email":"rh.demo@airecruitment.local","role":Role.RH,"first":"Youssef","last":"El Amrani","headline":"Talent Acquisition Manager","location":"Rabat, Maroc"},
    {"email":"candidat.demo@airecruitment.local","role":Role.CANDIDATE,"first":"Imane","last":"Khaldi","headline":"Développeuse Full Stack","location":"Casablanca, Maroc"},
    {"email":"candidat2.demo@airecruitment.local","role":Role.CANDIDATE,"first":"Omar","last":"Haddad","headline":"Data Analyst","location":"Marrakech, Maroc"},
    {"email":"candidat3.demo@airecruitment.local","role":Role.CANDIDATE,"first":"Salma","last":"Naji","headline":"UX/UI Designer","location":"Tanger, Maroc"},
]

async def get_or_create_user(spec):
    email = spec["email"].lower()
    user = await User.find_one(User.email == email)
    if not user:
        user = User(email=email, password_hash=hash_password(PASSWORD), role=spec["role"], status=UserStatus.ACTIVE, is_email_verified=True,
                    headline=spec.get("headline"), location=spec.get("location"))
        await user.insert()
        print("user created", email)
    else:
        user.status = UserStatus.ACTIVE
        user.is_email_verified = True
        user.role = spec["role"]
        if not user.headline: user.headline = spec.get("headline")
        if not user.location: user.location = spec.get("location")
        await user.save()
        print("user exists", email)
    cand = await Candidate.find_one(Candidate.user_id == user.id)
    if not cand:
        await Candidate(user_id=user.id, first_name=spec["first"], last_name=spec["last"], headline=spec.get("headline"), location=spec.get("location"), phone="+212600000000", summary=f"Profil démo pour {spec['first']} {spec['last']}.").insert()
    else:
        cand.first_name = spec["first"]; cand.last_name = spec["last"]
        if not cand.headline: cand.headline = spec.get("headline")
        if not cand.location: cand.location = spec.get("location")
        await cand.save()
    return user

async def get_or_create_category(name, description=""):
    slug = name.lower().replace(" ", "-").replace("é","e").replace("è","e").replace("&","et")
    c = await Category.find_one(Category.slug == slug)
    if c: return c
    c = Category(name=name, slug=slug, description=description)
    await c.insert(); print("category", name); return c

async def get_or_create_department(name, description=""):
    slug = name.lower().replace(" ", "-").replace("&", "et")
    d = await Department.find_one(Department.slug == slug)
    if d: return d
    d = Department(name=name, slug=slug, description=description)
    await d.insert(); print("department", name); return d

async def get_or_create_job(title, **kwargs):
    slug = kwargs.pop("slug")
    j = await Job.find_one(Job.slug == slug)
    if j: return j
    j = Job(title=title, slug=slug, **kwargs)
    await j.insert(); print("job", title); return j

async def ensure_document(owner, filename="cv-demo.pdf"):
    existing = await Document.find_one(Document.owner_id == owner.id, Document.filename == filename)
    if existing: return existing
    content = b"%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n4 0 obj << /Length 55 >> stream\nBT /F1 18 Tf 20 80 Td (CV Demo - AI Recruitment) Tj ET\nendstream endobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\nxref\n0 6\n0000000000 65535 f \n0000000010 00000 n \n0000000060 00000 n \n0000000117 00000 n \n0000000240 00000 n \n0000000345 00000 n \ntrailer << /Root 1 0 R /Size 6 >>\nstartxref\n420\n%%EOF"
    key = f"demo/{owner.id}/{filename}"
    await store.put(key, content, "application/pdf")
    doc = Document(owner_id=owner.id, owner_type=owner.role.value, type=DocumentType.CV, filename=filename, mime_type="application/pdf", size=len(content), checksum="demo", file_key=key, version=1, is_primary=True)
    await doc.insert(); print("doc", filename, "for", owner.email); return doc

async def ensure_conversation(a, b):
    key = participant_key(str(a.id), str(b.id))
    conv = await Conversation.find_one(Conversation.participant_key == key)
    if conv: return conv
    conv = Conversation(participants=[a.id,b.id], participant_key=key, created_by=a.id, last_message_text="Oui, je suis disponible cette semaine pour un entretien en visioconférence.", last_message_at=utcnow())
    await conv.insert()
    msgs = [
        (a, "Bonjour, j'ai postulé au poste de Développeur Full Stack. Je reste disponible pour un échange."),
        (b, "Bonjour, merci pour votre candidature. Votre profil est intéressant, pouvez-vous préciser vos disponibilités ?"),
        (a, "Oui, je suis disponible cette semaine pour un entretien en visioconférence."),
    ]
    for sender, body in msgs:
        m = Message(conversation_id=conv.id, sender_id=sender.id, body=body, type="TEXT", read_by=[str(sender.id)], delivered_to=[str(a.id),str(b.id)])
        await m.insert()
    print("conversation", a.email, "<->", b.email)
    return conv

async def main():
    await connect_to_mongo()
    try:
        users = {}
        for spec in USERS:
            users[spec["email"]] = await get_or_create_user(spec)
        admin = users["admin@airecruitment.local"]
        rh = users["rh@airecruitment.local"]
        rh2 = users["rh.demo@airecruitment.local"]
        c1 = users["candidat.demo@airecruitment.local"]
        c2 = users["candidat2.demo@airecruitment.local"]
        c3 = users["candidat3.demo@airecruitment.local"]

        cat_it = await get_or_create_category("Développement IT", "Postes tech, produit et ingénierie")
        cat_data = await get_or_create_category("Data & IA", "Data science, BI, intelligence artificielle")
        cat_design = await get_or_create_category("Design & Produit", "UX/UI, product design")
        cat_rh = await get_or_create_category("Ressources Humaines", "RH, recrutement, people ops")

        dep_eng = await get_or_create_department("Engineering", "Équipe technique")
        dep_product = await get_or_create_department("Product & Design", "Produit et design")
        dep_hr = await get_or_create_department("People", "Ressources humaines")

        jobs_specs = [
            dict(title="Développeur Full Stack (React / FastAPI)", slug="developpeur-full-stack-react-fastapi", recruiter_id=rh.id, department_id=dep_eng.id, category_id=cat_it.id, description="Nous recherchons un développeur full stack pour construire des fonctionnalités produit à fort impact sur notre plateforme de recrutement.", responsibilities=["Développer des features frontend/backend","Collaborer avec l'équipe produit","Écrire des tests et documenter"], required_skills=["React","TypeScript","Python","FastAPI","MongoDB"], education_level="Bac+5", experience_years=2, location="Casablanca", remote=True, employment_type=EmploymentType.CDI, salary=SalaryRange(min=12000,max=18000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=5)),
            dict(title="Data Analyst", slug="data-analyst", recruiter_id=rh.id, department_id=dep_eng.id, category_id=cat_data.id, description="Analysez les données de recrutement pour améliorer la prise de décision RH.", responsibilities=["Construire des dashboards","Analyser les KPIs recrutement","Collaborer avec les équipes RH"], required_skills=["SQL","Python","Power BI","Excel"], education_level="Bac+3", experience_years=1, location="Rabat", remote=False, employment_type=EmploymentType.CDI, salary=SalaryRange(min=9000,max=14000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=3)),
            dict(title="UX/UI Designer", slug="ux-ui-designer", recruiter_id=rh2.id, department_id=dep_product.id, category_id=cat_design.id, description="Concevez des interfaces modernes et accessibles pour une plateforme SaaS RH.", responsibilities=["Créer des maquettes Figma","Mener des tests utilisateurs","Définir le design system"], required_skills=["Figma","UX Research","Design System","Prototypage"], education_level="Bac+3", experience_years=2, location="Casablanca", remote=True, employment_type=EmploymentType.CDI, salary=SalaryRange(min=10000,max=16000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=2)),
            dict(title="Ingénieur Machine Learning", slug="ingenieur-machine-learning", recruiter_id=rh2.id, department_id=dep_eng.id, category_id=cat_data.id, description="Participez à l'amélioration des modules de matching CV et d'assistant IA.", responsibilities=["Améliorer les modèles de matching","Travailler sur le NLP","Mettre en production des pipelines IA"], required_skills=["Python","NLP","Machine Learning","scikit-learn"], education_level="Bac+5", experience_years=3, location="Casablanca", remote=True, employment_type=EmploymentType.CDI, salary=SalaryRange(min=18000,max=28000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=1)),
            dict(title="Chargé(e) de Recrutement", slug="charge-de-recrutement", recruiter_id=rh.id, department_id=dep_hr.id, category_id=cat_rh.id, description="Gérez le cycle complet de recrutement et accompagnez les managers.", responsibilities=["Sourcer les candidats","Conduire les entretiens","Suivre les candidatures"], required_skills=["Recrutement","Communication","ATS","Entretien"], education_level="Bac+3", experience_years=1, location="Tanger", remote=False, employment_type=EmploymentType.CDD, salary=SalaryRange(min=7000,max=10000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=7)),
            dict(title="Stagiaire Développeur Web", slug="stagiaire-developpeur-web", recruiter_id=rh.id, department_id=dep_eng.id, category_id=cat_it.id, description="Stage de fin d'études pour participer au développement de la plateforme.", responsibilities=["Développer des composants UI","Corriger des bugs","Participer aux revues de code"], required_skills=["HTML","CSS","JavaScript","Git"], education_level="Bac+3", experience_years=0, location="Casablanca", remote=False, employment_type=EmploymentType.STAGE, salary=SalaryRange(min=3000,max=4000,currency="MAD"), status=JobStatus.PUBLISHED, published_at=utcnow()-timedelta(days=10)),
        ]
        jobs = {}
        for spec in jobs_specs:
            jobs[spec["slug"]] = await get_or_create_job(**spec)

        doc1 = await ensure_document(c1, "cv-imane-khaldi.pdf")
        doc2 = await ensure_document(c2, "cv-omar-haddad.pdf")
        doc3 = await ensure_document(c3, "cv-salma-naji.pdf")
        app_specs = [
            (jobs["developpeur-full-stack-react-fastapi"], c1, rh, doc1, ApplicationStatus.UNDER_REVIEW, 82.5),
            (jobs["data-analyst"], c2, rh, doc2, ApplicationStatus.SUBMITTED, 68.0),
            (jobs["ux-ui-designer"], c3, rh2, doc3, ApplicationStatus.SHORTLISTED, 74.0),
        ]
        for job, cand, rec, doc, status, score in app_specs:
            existing = await Application.find_one(Application.job_id == job.id, Application.candidate_id == cand.id)
            if existing:
                continue
            app = Application(job_id=job.id, candidate_id=cand.id, recruiter_id=rec.id, status=status, cv_document_id=doc.id, cover_letter_text="Je suis très motivé(e) par ce poste et je souhaite contribuer à vos projets.", ai_score=score, ai_status="DONE", timeline=[TimelineEvent(at=utcnow()-timedelta(days=2), status=ApplicationStatus.SUBMITTED, actor_id=str(cand.id), note="Candidature soumise"), TimelineEvent(at=utcnow()-timedelta(days=1), status=status, actor_id=str(rec.id), note="Mise à jour par le recruteur")])
            await app.insert(); print("application", cand.email, "->", job.title)

        await ensure_conversation(c1, rh)
        await ensure_conversation(c2, rh)

        for u, title, msg in [(c1, "Candidature en cours d'étude", "Votre candidature pour Développeur Full Stack est en cours d'étude."), (c2, "Candidature reçue", "Votre candidature pour Data Analyst a bien été reçue."), (rh, "Nouvelle candidature", "Imane Khaldi a postulé à l'offre Développeur Full Stack." )]:
            exists = await Notification.find_one(Notification.user_id == u.id, Notification.title == title)
            if not exists:
                await Notification(user_id=u.id, type="APPLICATION", title=title, body=msg, is_read=False).insert()

        print("SEED DONE")
        print("Demo accounts password:", PASSWORD)
    finally:
        await close_mongo()

if __name__ == "__main__":
    asyncio.run(main())
