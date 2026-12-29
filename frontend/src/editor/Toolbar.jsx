import { useLayoutEffect, useRef } from "react";

const MARGIN = 8;
const BAR_HEIGHT = 60;

const format = (command) => {
  document.execCommand("styleWithCSS", false, false);
  document.execCommand(command);
};

// Floats above the text that has the focus.
function Toolbar({ target, onQuote, onSource, onAsk }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const place = () => {
      const toolbar = ref.current;
      const box = target.getBoundingClientRect();
      const left = Math.min(box.left, window.innerWidth - toolbar.offsetWidth - MARGIN);
      const top = box.top - toolbar.offsetHeight - MARGIN;
      toolbar.style.left = `${Math.max(MARGIN, left)}px`;
      toolbar.style.top = `${Math.max(BAR_HEIGHT + 4, top)}px`;
      const isOut = box.bottom < BAR_HEIGHT || box.top > window.innerHeight;
      toolbar.style.visibility = isOut ? "hidden" : "visible";
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [target]);

  return (
    <div
      ref={ref}
      className="editor-toolbar"
      role="toolbar"
      aria-label="Mise en forme"
      // The text keeps the focus and its selection.
      onMouseDown={(event) => event.preventDefault()}
    >
      <button type="button" aria-label="Gras" onClick={() => format("bold")}>
        <strong>G</strong>
      </button>
      <button type="button" aria-label="Italique" onClick={() => format("italic")}>
        <em>I</em>
      </button>
      {onQuote && (
        <button type="button" onClick={onQuote}>
          Citation
        </button>
      )}
      {onSource && (
        <button type="button" onClick={onSource}>
          Source
        </button>
      )}
      {onAsk && (
        <button type="button" className="editor-ask" onClick={onAsk}>
          Faire vérifier
        </button>
      )}
    </div>
  );
}

export default Toolbar;
