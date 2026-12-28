import Dialog from "./Dialog";
import ImageCredit from "./ImageCredit";
import "./ImageModal.css";

function ImageModal({ imageSrc, imageAlt, credit, onClose }) {
  return (
    <Dialog label="Image agrandie" className="image-dialog" onClose={onClose}>
      <div className="dialog-header">
        <a className="secondary-button" href={imageSrc} download>
          Télécharger
        </a>
        <button type="button" className="secondary-button" onClick={onClose}>
          Fermer
        </button>
      </div>
      {/* Focusable, so that arrow keys can scroll it. */}
      <div className="image-dialog-view" tabIndex={0}>
        <img src={imageSrc} alt={imageAlt} />
      </div>
      <ImageCredit credit={credit} />
    </Dialog>
  );
}

export default ImageModal;
