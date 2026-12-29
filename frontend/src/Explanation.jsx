import DOMPurify from "dompurify";
import { memo, useMemo, useRef, useState } from "react";
import "./Explanation.css";
import { prepareExplanation } from "./explanationHtml";
import useIsWide from "./useIsWide";
import ZoomableImage from "./ZoomableImage";

// React writes the HTML again at each render, which would replace the thumbnail that
// has the focus. `memo` renders it only when the text changes.
const Html = memo(({ html }) => (
  <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
));

function Essential({ html, image, onImageClick }) {
  return (
    <>
      {html ? (
        <Html html={DOMPurify.sanitize(html)} />
      ) : (
        <p className="explanation-todo">Texte à écrire (essential.html)</p>
      )}
      <ZoomableImage image={image} onImageClick={onImageClick} />
    </>
  );
}

function Details({ explanation }) {
  return (
    <>
      <Html html={explanation.intro} />
      {explanation.sections.map((section, index) => (
        <details
          key={index}
          className="explanation-section"
          open={index === 0}
        >
          <summary>
            <span dangerouslySetInnerHTML={{ __html: section.title }} />
          </summary>
          <Html html={section.html} />
        </details>
      ))}
      <Html html={explanation.further} />
    </>
  );
}

export function Sources({ sources }) {
  return (
    <ol className="explanation-sources">
      {sources.map((source) => (
        <li key={source.href}>
          {source.label}
          <br />
          <a href={source.href} target="_blank" rel="noopener noreferrer">
            {source.href}
          </a>
        </li>
      ))}
    </ol>
  );
}

function Explanation({ question, image, onImageClick }) {
  const isWide = useIsWide();
  const [openTab, setOpenTab] = useState(0);
  const rootRef = useRef(null);
  const tabsRef = useRef(null);
  const explanation = useMemo(
    () =>
      prepareExplanation(
        question.explanation,
        question.takeaway,
        question.credits
      ),
    [question]
  );

  const parts = [
    {
      title: "L'essentiel",
      content: (
        <Essential
          html={question.essential}
          image={image}
          onImageClick={onImageClick}
        />
      ),
    },
    {
      title: "Explication en détails",
      content: <Details explanation={explanation} />,
    },
  ];
  if (explanation.sources.length > 0) {
    parts.push({
      title: "Sources",
      content: <Sources sources={explanation.sources} />,
      isFoldable: true,
    });
  }

  const openImage = (event) => {
    if (event.target.tagName !== "IMG" || !event.target.closest(".prose")) {
      return;
    }
    if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    const src = event.target.getAttribute("src");
    onImageClick({ src, alt: event.target.alt, credit: question.credits[src] });
  };

  const selectTab = (index) => {
    setOpenTab(index);
    rootRef.current.scrollIntoView?.({ block: "start" });
  };

  const handleTabKey = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = (openTab + step + parts.length) % parts.length;
    selectTab(index);
    tabsRef.current.children[index].focus({ preventScroll: true });
  };

  return (
    <div
      ref={rootRef}
      className="explanation"
      onClick={openImage}
      onKeyDown={openImage}
    >
      {isWide ? (
        <>
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Explication"
            className="explanation-tabs"
            onKeyDown={handleTabKey}
          >
            {parts.map(({ title }, index) => (
              <button
                key={title}
                type="button"
                role="tab"
                id={`tab-${index}`}
                aria-selected={index === openTab}
                aria-controls="explanation-panel"
                tabIndex={index === openTab ? 0 : -1}
                onClick={() => selectTab(index)}
              >
                {title}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id="explanation-panel"
            aria-labelledby={`tab-${openTab}`}
          >
            {parts[openTab].content}
          </div>
        </>
      ) : (
        parts.map(({ title, content, isFoldable }) =>
          isFoldable ? (
            <details key={title} className="explanation-section">
              <summary>
                {title} ({explanation.sources.length})
              </summary>
              {content}
            </details>
          ) : (
            <section key={title}>
              <h2>{title}</h2>
              {content}
            </section>
          )
        )
      )}
    </div>
  );
}

export default Explanation;
