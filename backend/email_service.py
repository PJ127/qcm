import mimetypes
import os
from email.message import EmailMessage

import aiosmtplib
from dotenv import load_dotenv

load_dotenv()

REASONS = {
    "correction": "Apporter une correction",
    "question": "Proposer une question",
    "courbes": "Donner des courbes officielles",
    "autre": "Autre",
}


def build_message(contact, from_email: str, to_email: str) -> EmailMessage:
    kind = "Contribution" if contact.contact_type == "contribuer" else "Contact"
    message = EmailMessage()
    message["From"] = from_email
    message["To"] = to_email
    message["Reply-To"] = contact.email
    message["Subject"] = f"{kind} - Pourquoi Vacciner"
    message.set_content(
        f"Nom : {contact.nom or 'Non renseigné'}\n"
        f"Prénom : {contact.prenom or 'Non renseigné'}\n"
        f"Raison : {REASONS[contact.raison]}\n"
        f"Courriel : {contact.email}\n\n"
        f"Message :\n{contact.message}\n"
    )
    for attachment in contact.attachments:
        mime, _ = mimetypes.guess_type(attachment.filename)
        maintype, subtype = (mime or "application/octet-stream").split("/", 1)
        if maintype in ("text", "message", "multipart"):
            maintype, subtype = "application", "octet-stream"
        message.add_attachment(
            attachment.data,
            maintype=maintype,
            subtype=subtype,
            filename=attachment.filename,
        )
    return message


async def send_contact_email(contact) -> None:
    """Send the message to the site owner only.

    No copy goes to the address typed in the form: nothing proves that it belongs
    to the sender, so a copy would let anyone send emails from this domain.
    """
    user = os.environ["SMTP_USER"]
    port = int(os.getenv("SMTP_PORT", "465"))
    message = build_message(
        contact,
        from_email=os.getenv("FROM_EMAIL", user),
        to_email=os.getenv("TO_EMAIL", user),
    )
    await aiosmtplib.send(
        message,
        hostname=os.environ["SMTP_HOST"],
        port=port,
        username=user,
        password=os.environ["SMTP_PASSWORD"],
        use_tls=port == 465,
        start_tls=port != 465,
        timeout=20,
    )
