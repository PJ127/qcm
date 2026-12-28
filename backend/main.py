"""Contact form API. The questions themselves are static files of the frontend."""

import logging
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException
from pydantic import Base64Bytes, BaseModel, EmailStr, Field, StringConstraints

from email_service import send_contact_email

logging.basicConfig(level=logging.INFO)

MAX_ATTACHMENTS_BYTES = 10 * 1024 * 1024

Name = Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)]
Filename = Annotated[
    str, StringConstraints(min_length=1, max_length=200, pattern=r"^[^\r\n\"/\\]+$")
]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10_000)]


class Attachment(BaseModel):
    filename: Filename
    data: Base64Bytes


class Contact(BaseModel):
    email: EmailStr
    nom: Name = ""
    prenom: Name = ""
    raison: Literal["correction", "question", "courbes", "autre"] = "autre"
    message: Message
    contact_type: Literal["contact", "contribuer"] = "contact"
    attachments: list[Attachment] = Field(default_factory=list, max_length=5)


app = FastAPI()


@app.post("/contact/")
async def send_contact(contact: Contact):
    if sum(len(a.data) for a in contact.attachments) > MAX_ATTACHMENTS_BYTES:
        raise HTTPException(status_code=413, detail="Attachments are too large")
    try:
        await send_contact_email(contact)
    except Exception:
        logging.exception("Could not send the contact email")
        raise HTTPException(status_code=502, detail="Failed to send email") from None
    return {"status": "success"}
