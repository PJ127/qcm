import { useLayoutEffect, useRef, useState } from "react";
import { fromEditable, SOURCE_CLASS, toEditable } from "./inlineHtml";

const pastePlainText = (event) => {
  event.preventDefault();
  const text = event.clipboardData.getData("text/plain").replace(/\s+/g, " ");
  document.execCommand("insertText", false, text);
};

const insertLineBreak = (event) => {
  if (event.key !== "Enter" || event.currentTarget.querySelector("p, li")) return;
  event.preventDefault();
  document.execCommand("insertLineBreak");
};

// A text without any formatting. Once drawn, only the browser changes it: drawing it
// again would move the caret.
export function EditableText({ as = "span", label, text, onChange, ...props }) {
  const Tag = as;
  const [initial] = useState(text);
  return (
    <Tag
      {...props}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={label}
      data-hint={label}
      onPaste={pastePlainText}
      onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      onInput={({ currentTarget }) => onChange(currentTarget.textContent)}
    >
      {initial}
    </Tag>
  );
}

// A text with its formatting and, when `sources` is given, its numbered sources.
export function EditableHtml({
  as = "div",
  label,
  html,
  sources,
  onChange,
  onKeyDown = insertLineBreak,
  ...props
}) {
  const Tag = as;
  const ref = useRef(null);
  // React writes the HTML again when this object changes.
  const [initial] = useState(() => ({ __html: toEditable(html) }));

  useLayoutEffect(() => {
    for (const source of ref.current.querySelectorAll(`.${SOURCE_CLASS}`)) {
      const index = sources?.findIndex(({ href }) => href === source.dataset.href);
      source.textContent = `[${index >= 0 ? index + 1 : "?"}]`;
    }
  });

  return (
    <Tag
      {...props}
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      data-hint={label}
      data-rich=""
      onPaste={pastePlainText}
      onKeyDown={onKeyDown}
      onInput={({ currentTarget }) => {
        const value = fromEditable(currentTarget);
        // An empty element shows its hint; the browser leaves a <br> in it.
        if (!value) currentTarget.replaceChildren();
        onChange(value);
      }}
      dangerouslySetInnerHTML={initial}
    />
  );
}
