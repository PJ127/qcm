import { useEffect, useState } from "react";
import EditableQuestion from "./EditableQuestion";
import EditorBar from "./EditorBar";
import useContent from "./useContent";

function EditedQuestion({ question, onEdit, onPreview, ...props }) {
  const edition = useContent(question.id, onEdit);
  const { content, status, canUndo, undo, retry } = edition;
  const isSaved = ["loading", "saved", "unavailable"].includes(status);

  useEffect(() => {
    if (isSaved) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isSaved]);

  return (
    <>
      <EditorBar
        isEditing
        status={status}
        canUndo={canUndo}
        onUndo={undo}
        onRetry={retry}
        onToggle={onPreview}
      />
      {content && (
        <EditableQuestion question={question} edition={edition} {...props} />
      )}
    </>
  );
}

// Adds the "Modifier" bar to a question. Its children are the page of the reader.
function Editor({ children, onPreview, ...props }) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <EditedQuestion
        key={props.question.id}
        onPreview={() => {
          onPreview();
          setIsEditing(false);
        }}
        {...props}
      />
    );
  }
  return (
    <>
      <EditorBar isEditing={false} onToggle={() => setIsEditing(true)} />
      {children}
    </>
  );
}

export default Editor;
