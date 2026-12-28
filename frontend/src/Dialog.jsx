import { useLayoutEffect, useRef } from "react";
import "./Dialog.css";

// A native modal dialog: the browser keeps the focus inside, closes it with Escape
// and gives the focus back. It is open as long as it is rendered.
function Dialog({ label, className = "", onClose, children }) {
  const dialogRef = useRef(null);
  const pressedOutside = useRef(false);

  // A layout effect closes it while it is still in the page, which is what makes
  // the browser give the focus back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleClose = () => {
    if (dialogRef.current && !dialogRef.current.open) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={`dialog ${className}`}
      aria-label={label}
      onClose={handleClose}
      onMouseDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Selecting text and releasing the mouse outside must not close it.
        if (pressedOutside.current && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="dialog-content">{children}</div>
    </dialog>
  );
}

export default Dialog;
