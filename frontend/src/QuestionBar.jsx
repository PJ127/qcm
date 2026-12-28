import { useEffect, useRef, useState } from "react";
import "./QuestionBar.css";
import ContactModal from "./ContactModal";

const STATUS = {
  correct: { mark: "✓", label: "Bonne réponse :" },
  incorrect: { mark: "✕", label: "Mauvaise réponse :" },
};

function QuestionBar({ questions, currentIndex, getStatus, onQuestionSelect }) {
  const [contactType, setContactType] = useState(null); // "contact" or "contribuer"
  const titlesRef = useRef(null);

  // On a phone the titles are a strip that scrolls sideways.
  useEffect(() => {
    const titles = titlesRef.current;
    const current = titles.querySelector("[aria-current]");
    if (!current) return;
    titles.scrollLeft =
      current.offsetLeft - (titles.clientWidth - current.offsetWidth) / 2;
  }, [currentIndex]);

  return (
    <>
      <a className="skip-link" href="#question">
        Aller à la question
      </a>
      <header className="question-bar">
        <a
          href="http://pourquoi-vacciner.fr"
          target="_blank"
          rel="noopener noreferrer"
          className="question-bar-logo"
        >
          <img src="/logo-pqv.webp" alt="Pourquoi vacciner ?" />
        </a>
        <nav
          ref={titlesRef}
          className="question-bar-titles"
          aria-label="Questions"
        >
          {questions.map((question, index) => {
            const status = getStatus(question);
            return (
              <button
                key={question.id}
                type="button"
                data-status={status}
                aria-current={index === currentIndex ? "step" : undefined}
                onClick={() => onQuestionSelect(index)}
              >
                {STATUS[status] && (
                  <>
                    <span aria-hidden="true">{STATUS[status].mark} </span>
                    <span className="visually-hidden">
                      {STATUS[status].label}
                    </span>{" "}
                  </>
                )}
                {question.title}
              </button>
            );
          })}
        </nav>
        <div className="question-bar-contact">
          <button type="button" onClick={() => setContactType("contact")}>
            Contact
          </button>
          <button type="button" onClick={() => setContactType("contribuer")}>
            Contribuer
            <span className="question-bar-wide"> au questionnaire</span>
          </button>
        </div>
      </header>
      {contactType && (
        <ContactModal
          onClose={() => setContactType(null)}
          type={contactType}
        />
      )}
    </>
  );
}

export default QuestionBar;
