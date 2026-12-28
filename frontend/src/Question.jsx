import { useEffect, useRef, useState } from "react";
import "./Question.css";
import Explanation from "./Explanation";
import ImageCredit from "./ImageCredit";
import Takeaway from "./Takeaway";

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
  const takeawayRef = useRef(null);
  const validated = answer !== undefined;
  const isCorrect = validated && question.choices[answer].correct;
  const src = validated ? question.explanationImage : question.image;
  const image = {
    src,
    credit: question.credits[src],
    alt: validated
      ? `Illustration de l'explication : ${question.title}`
      : `Illustration de la question : ${question.title}`,
  };

  useEffect(() => {
    if (validated) {
      takeawayRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [validated]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (validated) onNext();
    else onAnswer(selected);
  };

  const getChoiceClass = (choice, index) => {
    if (validated && choice.correct) return "radiobutton correct";
    if (validated && index === answer) return "radiobutton incorrect";
    return "radiobutton";
  };

  return (
    <main className="page">
      <h1>{question.title}</h1>
      <div className="quiz-container">
        <div className="question-and-takeaway-container">
          <div className="question-container">
            <h2 className="question-number">
              Question {questionNumber} / {totalQuestions}
            </h2>
            <p className="question-text">{question.text}</p>
            <form className="choices-container" onSubmit={handleSubmit}>
              {question.choices.map((choice, index) => (
                <label key={index} className={getChoiceClass(choice, index)}>
                  <input
                    type="radio"
                    name="choice"
                    checked={selected === index}
                    onChange={() => setSelected(index)}
                    disabled={validated}
                  />
                  {choice.text}
                </label>
              ))}
              <div id="answer-and-submit-container">
                {validated && (
                  <span
                    id="correct-answer"
                    role="status"
                    className={isCorrect ? "correct" : "incorrect"}
                  >
                    {isCorrect ? "Bonne réponse !" : "Mauvaise réponse !"}
                  </span>
                )}
                <button
                  type="submit"
                  id="choice-button"
                  className={validated ? "validated" : ""}
                  disabled={selected === null}
                >
                  {validated ? "Suivant" : "Valider"}
                </button>
              </div>
            </form>
          </div>
          <div ref={takeawayRef}>
            {validated && <Takeaway html={question.takeaway} />}
          </div>
        </div>
        <div className="separator"></div>
        <div className="image-container">
          <button
            type="button"
            className="image-button"
            title="Agrandir l'image"
            onClick={() => onImageClick(image)}
          >
            <img src={image.src} alt={image.alt} className="question-image" />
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
      </div>
    </main>
  );
}

export default Question;
