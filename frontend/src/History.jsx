import { useState } from "react";
import "./History.css";
import ContactModal from "./ContactModal";

function History({ questions, currentIndex, getStatus, onQuestionSelect }) {
  const [isVisible, setIsVisible] = useState(true);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactType, setContactType] = useState("contact"); // "contact" or "contribuer"

  const toggleSidebar = () => {
    setIsVisible(!isVisible);
  };

  const handleContactClick = () => {
    setContactType("contact");
    setShowContactModal(true);
  };

  const handleContribuerClick = () => {
    setContactType("contribuer");
    setShowContactModal(true);
  };

  const closeModal = () => {
    setShowContactModal(false);
  };

  return (
    <>
      <div className={`sidebar ${isVisible ? "visible" : "hidden"}`}>
        <button
          className="sidebar-toggle"
          onClick={toggleSidebar}
          title={isVisible ? "Cacher l'historique" : "Afficher l'historique"}
        >
          {isVisible ? "◀" : "▶"}
        </button>

        <div className="sidebar-content">
          <h3>Historique</h3>
          <div className="question-indicators">
            {questions.map((question, index) => (
              <button
                key={question.id}
                className={`question-indicator ${
                  index === currentIndex ? "current" : ""
                } ${getStatus(question)}`}
                aria-current={index === currentIndex ? "step" : undefined}
                onClick={() => onQuestionSelect(index)}
              >
                {question.title}
              </button>
            ))}
          </div>
          <div className="sidebar-footer">
            <a
              href="http://pourquoi-vacciner.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="logo-link"
            >
              <img
                src="/logo-pqv.png"
                alt="Pourquoi Vacciner"
                className="logo-image"
              />
            </a>
            <button
              className="footer-button contact-button"
              onClick={handleContactClick}
            >
              Contact
            </button>
            <button
              className="footer-button contribuer-button"
              onClick={handleContribuerClick}
            >
              Contribuer au questionnaire
            </button>
          </div>
        </div>
      </div>
      {showContactModal && (
        <ContactModal
          isOpen={showContactModal}
          onClose={closeModal}
          type={contactType}
        />
      )}
    </>
  );
}

export default History;
