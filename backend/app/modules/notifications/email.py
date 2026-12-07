"""Emails transactionnels avec codes à 6 chiffres (aucun lien localhost).

Pour limiter le risque de classement en spam : texte brut uniquement, objet clair,
expéditeur aligné sur le compte SMTP authentifié, aucun URL ni pièce jointe,
et en-têtes RFC 3834 indiquant un message automatique.
"""

import logging
import smtplib
from email.message import EmailMessage

from ...core.config import settings

logger = logging.getLogger(__name__)


def _send(to: str, subject: str, body: str) -> None:
    if not settings.SMTP_HOST:
        logger.info("EMAIL(dev) pour %s | %s | %s", to, subject, body)
        return

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.SMTP_FROM
    message["To"] = to
    message["Reply-To"] = settings.SMTP_USER or settings.SMTP_FROM
    message["Auto-Submitted"] = "auto-generated"
    message["X-Auto-Response-Suppress"] = "All"
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as client:
            client.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                client.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            client.send_message(message)
        logger.info("Email envoyé à %s | %s", to, subject)
    except Exception as exc:  # noqa: BLE001 - l'inscription ne doit pas échouer à cause du SMTP
        logger.error("Échec de l'envoi d'email à %s : %s", to, exc)


def send_verification_code(email: str, code: str) -> None:
    body = (
        "Votre code de vérification AI Recruitment est :\n\n"
        f"    {code}\n\n"
        "Saisissez ce code dans l'application dans les 15 minutes.\n"
        "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\n"
        "AI Recruitment Platform\n"
    )
    _send(email, "Votre code de vérification AI Recruitment", body)


def send_password_reset_code(email: str, code: str) -> None:
    body = (
        "Votre code de réinitialisation du mot de passe est :\n\n"
        f"    {code}\n\n"
        "Saisissez ce code dans l'application dans les 15 minutes.\n"
        "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\n"
        "AI Recruitment Platform\n"
    )
    _send(email, "Votre code de réinitialisation AI Recruitment", body)
