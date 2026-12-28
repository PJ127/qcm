import DOMPurify from "dompurify";
import "./Takeaway.css";

function Takeaway({ html }) {
  return (
    <aside className="takeaway">
      <h2>À retenir, selon l'auteur</h2>
      <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
    </aside>
  );
}

export default Takeaway;
