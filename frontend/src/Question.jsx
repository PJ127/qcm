import { useEffect, useRef, useState } from "react";
import "./Question.css";
import Explanation from "./Explanation";
import ImageCredit from "./ImageCredit";
import Takeaway from "./Takeaway";

const RESULT_MARKS = { right: "✓", wrong: "✕" };

function Question({
  question,
  answer,
  onAnswer,
  onNext,
  onImageClick,
  questionNumber,
  totalQuestions,
}) {
  const [selected, setSelected] = useState(answer ?? null);
  const verdictRef = useRef(null);
  const sideRef = useRef(null);
  const validated = answer !== undefined;
  const wasValidated = useRef(validated);
  const isCorrect = validated && question.choices[answer].correct;
  const goodChoice = question.choices.find((choice) => choice.correct);
  const src = validated ? question.explanationImage : question.image;
  const image = {
    src,
    credit: question.credits[src],
    alt: validated
      ? `Illustration de l'explication : ${question.title}`
      : `Illustration de la question : ${question.title}`,
  };

  // The button that had the focus is gone once the answer is validated.
  useEffect(() => {
    if (validated && !wasValidated.current) {
      verdictRef.current.focus({ preventScroll: true });
      verdictRef.current.scrollIntoView?.({ block: "nearest" });
      sideRef.current.scrollTop = 0;
    }
    wasValidated.current = validated;
  }, [validated]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onAnswer(selected);
  };

  const getResult = (choice, index) => {
    if (!validated) return undefined;
    if (choice.correct) return "right";
    return index === answer ? "wrong" : "other";
  };

  const getResultLabel = (choice, index) => {
    if (!validated) return null;
    if (index === answer) {
      return choice.correct ? "Votre réponse, juste" : "Votre réponse";
    }
    return choice.correct ? "Bonne réponse" : null;
  };

  return (
    <main className={`question ${validated ? "validated" : ""}`}>
      <div className="question-main">
        <div className="question-heading">
          <p className="question-number">
            Question {questionNumber} sur {totalQuestions} · {question.title}
          </p>
          <h1>{question.text}</h1>
        </div>
        <div className="question-answer">
          <form onSubmit={handleSubmit}>
            <fieldset className="choices" disabled={validated}>
              <legend className="visually-hidden">Choisissez une réponse</legend>
              {question.choices.map((choice, index) => {
                const result = getResult(choice, index);
                const label = getResultLabel(choice, index);
                return (
                  <label key={index} className="choice" data-result={result}>
                    <input
                      type="radio"
                      name="choice"
                      checked={selected === index}
                      onChange={() => setSelected(index)}
                    />
                    {RESULT_MARKS[result] && (
                      <span className="result-mark" aria-hidden="true">
                        {RESULT_MARKS[result]}
                      </span>
                    )}
                    <span className="choice-text">{choice.text}</span>
                    {label && <span className="choice-label">{label}</span>}
                  </label>
                );
              })}
            </fieldset>
            {!validated && (
              <button
                type="submit"
                className="primary-button"
                disabled={selected === null}
              >
                Valider
              </button>
            )}
          </form>
          {validated && (
            <>
              <div
                ref={verdictRef}
                tabIndex={-1}
                className="verdict"
                data-result={isCorrect ? "right" : "wrong"}
              >
                <span className="result-mark" aria-hidden="true">
                  {isCorrect ? RESULT_MARKS.right : RESULT_MARKS.wrong}
                </span>
                <div>
                  <strong>
                    {isCorrect ? "Bonne réponse" : "Mauvaise réponse"}
                  </strong>
                  {!isCorrect && (
                    <p>Il fallait répondre : {goodChoice.text}</p>
                  )}
                </div>
              </div>
              <Takeaway html={question.takeaway} />
            </>
          )}
        </div>
        {validated && (
          <button
            type="button"
            className="primary-button question-next"
            onClick={onNext}
          >
            Suivant
          </button>
        )}
      </div>
      <div className="question-side" ref={sideRef}>
        <button
          type="button"
          className="image-button"
          onClick={() => onImageClick(image)}
        >
          <img src={image.src} alt={image.alt} />
          <span className="image-button-hint">Agrandir</span>
        </button>
        <ImageCredit credit={image.credit} />
        {validated && (
          <Explanation
            html={question.explanation}
            credits={question.credits}
            onImageClick={onImageClick}
          />
        )}
      </div>
    </main>
  );
}

export default Question;
