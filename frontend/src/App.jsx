import { useCallback, useState } from "react";
import ImageModal from "./ImageModal";
import Quiz from "./Quiz";

function App({ questions }) {
  const [openImage, setOpenImage] = useState(null);
  const closeImage = useCallback(() => setOpenImage(null), []);

  return (
    <>
      <Quiz questions={questions} onImageClick={setOpenImage} />
      {openImage && (
        <ImageModal
          imageSrc={openImage.src}
          imageAlt={openImage.alt}
          onClose={closeImage}
        />
      )}
    </>
  );
}

export default App;
