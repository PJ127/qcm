import "./Editor.css";

const STATUS = {
  loading: "Ouverture…",
  unavailable: "Impossible de lire les fichiers de cette question.",
  saved: "Enregistré",
  unsaved: "Modification en cours…",
  saving: "Enregistrement…",
  error: "Non enregistré : le serveur local ne répond pas correctement.",
  conflict: "Non enregistré : les fichiers ont été modifiés ailleurs.",
};

// `end` is left out on a phone.
const MODES = [
  { id: "edit", label: "Modifier" },
  { id: "before", label: "Avant", end: " la réponse" },
  { id: "after", label: "Après", end: " la réponse" },
];

function EditorBar({
  mode,
  status,
  canUndo,
  onUndo,
  onRetry,
  onSelectMode,
  reviewCount,
  onNextReview,
}) {
  const isEditing = mode === "edit";
  return (
    <div className="editor-bar">
      <div className="editor-modes">
        {MODES.map(({ id, label, end }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === mode}
            onClick={() => id !== mode && onSelectMode(id)}
          >
            {label}
            {end && <span className="editor-bar-wide">{end}</span>}
          </button>
        ))}
      </div>
      <p role="status">{isEditing && STATUS[status]}</p>
      {status === "error" && (
        <button type="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
      {status === "conflict" && (
        <button type="button" onClick={() => window.location.reload()}>
          Recharger
        </button>
      )}
      {isEditing && (
        <button type="button" disabled={!canUndo} onClick={onUndo}>
          Annuler
        </button>
      )}
      {reviewCount > 0 && (
        <button type="button" onClick={onNextReview}>
          <span className="editor-bar-wide">Remarque suivante </span>
          <span aria-hidden="true" className="editor-bar-narrow">
            ↓{" "}
          </span>
          ({reviewCount})
        </button>
      )}
    </div>
  );
}

export default EditorBar;
