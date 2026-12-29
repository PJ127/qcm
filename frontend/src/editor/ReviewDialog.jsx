import { useState } from "react";
import Dialog from "../Dialog";

function ReviewDialog({ isReply, onSubmit, onClose }) {
  const [hasFailed, setHasFailed] = useState(false);
  const title = isReply ? "Répondre à Claude" : "Faire vérifier ce texte";

  const handleSubmit = async (event) => {
    event.preventDefault();
    const comment = new FormData(event.currentTarget).get("comment").trim();
    try {
      await onSubmit(comment);
      onClose();
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <Dialog label={title} onClose={onClose}>
      <form className="editor-source-form" onSubmit={handleSubmit}>
        <h2>{title}</h2>
        <label>
          {isReply ? "Votre réponse" : "Votre question (facultatif)"}
          <textarea name="comment" rows={4} required={isReply} />
        </label>
        {hasFailed && (
          <p role="alert">La demande n'est pas partie : le serveur local ne répond pas.</p>
        )}
        <div className="editor-actions">
          <button type="submit" className="secondary-button">
            Envoyer
          </button>
          <button type="button" className="secondary-button" onClick={onClose}>
            Fermer
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default ReviewDialog;
