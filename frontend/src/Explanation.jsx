import { useMemo } from "react";
import "./Explanation.css";
import { prepareExplanation } from "./explanationHtml";

function Explanation({ html, credits, onImageClick }) {
  const explanation = useMemo(() => prepareExplanation(html), [html]);

  const openImage = (event) => {
    if (event.target.tagName !== "IMG") return;
    if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    const src = event.target.getAttribute("src");
    onImageClick({ src, alt: event.target.alt, credit: credits[src] });
  };

  return (
    <div className="explanation-container">
      <h3>Explication :</h3>
      <div
        className="explanation-html"
        onClick={openImage}
        onKeyDown={openImage}
        dangerouslySetInnerHTML={{ __html: explanation.html }}
      />
      {explanation.sources.length > 0 && (
        <div>
          <p id="sources_title">Sources :</p>
          <ul id="sources_list">
            {explanation.sources.map((source, index) => (
              <li key={source.href}>
                [{index + 1}] {source.label} :{" "}
                <a href={source.href} target="_blank" rel="noopener noreferrer">
                  {source.href}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default Explanation;
