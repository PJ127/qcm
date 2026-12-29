import { useEffect, useRef, useState } from "react";
import EditableQuestion from "./EditableQuestion";
import EditorBar from "./EditorBar";
import useContent from "./useContent";
import useReviews, { isOpen } from "./useReviews";

function EditedQuestion({ question, onEdit, onSelectMode, ...props }) {
  const edition = useContent(question.id, onEdit);
  const { content, status, canUndo, undo, retry } = edition;
  const reviewing = useReviews(question.id, content);
  const pageRef = useRef(null);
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
        mode="edit"
        onSelectMode={onSelectMode}
        status={status}
        canUndo={canUndo}
        onUndo={undo}
        onRetry={retry}
        reviewCount={content ? reviewing.reviews.filter(isOpen).length : 0}
        onNextReview={() => pageRef.current.showNextReview()}
      />
      {content && (
        <EditableQuestion
          ref={pageRef}
          question={question}
          edition={edition}
          reviewing={reviewing}
          {...props}
        />
      )}
    </>
  );
}

// Adds a bar to a question, to edit it or to see it before or after the answer. Its
// children are the page of the reader.
function Editor({ children, isAnswered, onPreview, ...props }) {
  const [isEditing, setIsEditing] = useState(false);

  const selectMode = (mode) => {
    setIsEditing(mode === "edit");
    if (mode !== "edit") onPreview(mode === "after");
  };

  if (isEditing) {
    return <EditedQuestion key={props.question.id} onSelectMode={selectMode} {...props} />;
  }
  return (
    <>
      <EditorBar mode={isAnswered ? "after" : "before"} onSelectMode={selectMode} />
      {children}
    </>
  );
}

export default Editor;
