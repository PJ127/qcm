import DOMPurify from "dompurify";
import "./Takeaway.css";

function Takeaway({ html }) {
  return (
    <div className="takeaway-container">
      <div
        id="takeaway"
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
      />
    </div>
  );
}

export default Takeaway;
