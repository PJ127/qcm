import { useEffect, useRef, useState } from "react";
import "./ContactModal.css";
import Dialog from "./Dialog";

function ContactModal({ onClose, type }) {
  const [formData, setFormData] = useState({
    email: "",
    nom: "",
    prenom: "",
    raison: "autre",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [hasFailed, setHasFailed] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const formRef = useRef(null);
  const closeTimer = useRef(null);

  // Closed by hand after sending: the timer must not close the next form.
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = reader.result.split(",")[1];
        setAttachments((prev) => [
          ...prev,
          { filename: file.name, data: base64Data },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Le courriel est obligatoire";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Veuillez entrer un courriel valide";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Le message est obligatoire";
    }

    setErrors(newErrors);
    const [firstError] = Object.keys(newErrors);
    if (firstError) formRef.current.elements[firstError].focus();
    return !firstError;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setHasFailed(false);
    setSubmitMessage("");

    try {
      // Send email via API
      const response = await fetch(`/api/contact/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          nom: formData.nom,
          prenom: formData.prenom,
          raison: formData.raison,
          message: formData.message,
          contact_type: type,
          attachments,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send email");
      }

      setSubmitMessage(
        "Votre message a été envoyé avec succès !"
      );

      // Reset form after a delay
      closeTimer.current = setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (error) {
      console.error("Error sending email:", error);
      setHasFailed(true);
      setSubmitMessage(
        "Une erreur est survenue. Veuillez réessayer plus tard ou écrire directement à contact@pourquoi-vacciner.fr"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      email: "",
      nom: "",
      prenom: "",
      raison: "autre",
      message: "",
    });
    setErrors({});
    setSubmitMessage("");
    setAttachments([]);
    onClose();
  };

  const title = type === "contribuer" ? "Contribuer" : "Contact";

  // Ties a field to its error for screen readers.
  const errorProps = (name) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const renderError = (name) =>
    errors[name] && (
      <span id={`${name}-error`} className="error-message">
        {errors[name]}
      </span>
    );

  return (
    <Dialog label={title} onClose={handleClose}>
      <div className="dialog-header">
        <h2>{title}</h2>
        <button
          type="button"
          className="secondary-button"
          onClick={handleClose}
        >
          Fermer
        </button>
      </div>
      <p className="contact-subtitle">
        {type === "contribuer"
          ? "Aidez-nous à améliorer ce quiz en proposant des questions ou des corrections"
          : "Contactez-nous pour toute question ou suggestion"}
      </p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="email">
            Courriel <span className="required">*</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            aria-required="true"
            value={formData.email}
            onChange={handleChange}
            placeholder="votre@courriel.fr"
            {...errorProps("email")}
          />
          {renderError("email")}
        </div>

        <div className="form-group">
          <label htmlFor="nom">Nom</label>
          <input
            type="text"
            id="nom"
            name="nom"
            autoComplete="family-name"
            value={formData.nom}
            onChange={handleChange}
            placeholder="Votre nom (facultatif)"
          />
        </div>

        <div className="form-group">
          <label htmlFor="prenom">Prénom</label>
          <input
            type="text"
            id="prenom"
            name="prenom"
            autoComplete="given-name"
            value={formData.prenom}
            onChange={handleChange}
            placeholder="Votre prénom (facultatif)"
          />
        </div>

        <div className="form-group">
          <label htmlFor="raison">
            Raison <span className="required">*</span>
          </label>
          <select
            id="raison"
            name="raison"
            value={formData.raison}
            onChange={handleChange}
          >
            <option value="correction">Apporter une correction</option>
            <option value="question">Proposer une question</option>
            <option value="courbes">Donner des courbes officielles</option>
            <option value="autre">Autre</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="message">
            Message <span className="required">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            aria-required="true"
            value={formData.message}
            onChange={handleChange}
            rows="6"
            placeholder="Votre message..."
            {...errorProps("message")}
          />
          {renderError("message")}
        </div>

        <div className="form-group">
          <label htmlFor="attachments">
            Pièces jointes <span className="optional">(facultatif)</span>
          </label>
          <input
            type="file"
            id="attachments"
            onChange={handleFileChange}
            multiple
          />
          {attachments.length > 0 && (
            <ul className="attachments-list">
              {attachments.map((attachment, index) => (
                <li key={index}>
                  <span>{attachment.filename}</span>
                  <button
                    type="button"
                    className="secondary-button"
                    aria-label={`Retirer ${attachment.filename}`}
                    onClick={() => removeAttachment(index)}
                  >
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="contact-info">
          Vous pouvez aussi écrire directement à{" "}
          <a href="mailto:contact@pourquoi-vacciner.fr">
            contact@pourquoi-vacciner.fr
          </a>
        </p>
        <div role="status">
          {submitMessage && (
            <p className={`submit-message ${hasFailed ? "failed" : ""}`}>
              {submitMessage}
            </p>
          )}
        </div>
        <div className="form-buttons">
          <button
            type="button"
            className="secondary-button"
            onClick={handleClose}
          >
            Annuler
          </button>
          <button
            type="submit"
            className="primary-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Envoi..." : "Envoyer"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default ContactModal;
