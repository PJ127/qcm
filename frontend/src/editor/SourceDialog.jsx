import { useState } from "react";
import Dialog from "../Dialog";
import { findSourceProblem } from "./inlineHtml";

function SourceDialog({ source, onSubmit, onRemove, onClose }) {
  const [problem, setProblem] = useState(null);
  const title = source ? "Modifier la source" : "Ajouter une source";

  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = {
      label: data.get("label").trim(),
      href: data.get("href").trim(),
    };
    const found = findSourceProblem(value);
    setProblem(found);
    if (!found) onSubmit(value);
  };

  return (
    <Dialog label={title} onClose={onClose}>
      <form className="editor-source-form" onSubmit={handleSubmit} noValidate>
        <h2>{title}</h2>
        <label>
          Nom et année
          <input name="label" defaultValue={source?.label} />
        </label>
        <label>
          Adresse du document
          <input
            name="href"
            type="url"
            defaultValue={source?.href}
            placeholder="https://"
          />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <div className="editor-actions">
          <button type="submit" className="secondary-button">
            Valider
          </button>
          {source && (
            <button type="button" className="secondary-button" onClick={onRemove}>
              Retirer la source
            </button>
          )}
          <button type="button" className="secondary-button" onClick={onClose}>
            Fermer
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default SourceDialog;
