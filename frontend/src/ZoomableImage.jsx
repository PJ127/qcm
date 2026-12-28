import ImageCredit from "./ImageCredit";
import "./ZoomableImage.css";

function ZoomableImage({ image, onImageClick }) {
  return (
    <div className="zoomable-image">
      <button type="button" onClick={() => onImageClick(image)}>
        <img src={image.src} alt={image.alt} />
        <span className="zoomable-image-hint">Agrandir</span>
      </button>
      <ImageCredit credit={image.credit} />
    </div>
  );
}

export default ZoomableImage;
