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

function EditorBar({ isEditing, status, canUndo, onUndo, onRetry, onToggle }) {
  return (
    <div className="editor-bar">
      <div className="editor-modes">
        <button
          type="button"
          aria-pressed={isEditing}
          onClick={isEditing ? undefined : onToggle}
        >
          Modifier
        </button>
        <button
          type="button"
          aria-pressed={!isEditing}
          onClick={isEditing ? onToggle : undefined}
        >
          Aperçu
        </button>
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
    </div>
  );
}

export default EditorBar;
