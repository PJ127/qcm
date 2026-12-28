import { useEffect, useRef, useState } from "react";
import Question from "./Question";
import QuestionBar from "./QuestionBar";
import Result from "./Result";
import {
  getScore,
  isComplete,
  isCorrect,
  nextUnanswered,
} from "./quizState";

function Quiz({ questions, onImageClick }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResult, setShowResult] = useState(false);
  const question = questions[currentIndex];

  const layoutRef = useRef(null);
  const movedByNext = useRef(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    // "Suivant" is gone with its question: the focus goes to the new title.
    if (movedByNext.current) {
      layoutRef.current.querySelector("h1").focus({ preventScroll: true });
    }
    movedByNext.current = false;
  }, [currentIndex, showResult]);

  const handleSelect = (index) => {
    setCurrentIndex(index);
    setShowResult(false);
  };

  const handleNext = () => {
    movedByNext.current = true;
    if (isComplete(questions, answers)) {
      setShowResult(true);
    } else {
      setCurrentIndex(nextUnanswered(questions, answers, currentIndex));
    }
  };

  const getStatus = (item) => {
    if (!(item.id in answers)) return "not_answered";
    return isCorrect(item, answers) ? "correct" : "incorrect";
  };

  return (
    <div className="quiz-layout" ref={layoutRef}>
      <QuestionBar
        questions={questions}
        currentIndex={showResult ? -1 : currentIndex}
        getStatus={getStatus}
        onQuestionSelect={handleSelect}
      />
      {showResult ? (
        <Result
          score={getScore(questions, answers)}
          total={questions.length}
        />
      ) : (
        <Question
          key={question.id}
          question={question}
          answer={answers[question.id]}
          onAnswer={(choiceIndex) =>
            setAnswers({ ...answers, [question.id]: choiceIndex })
          }
          onNext={handleNext}
          onImageClick={onImageClick}
          questionNumber={currentIndex + 1}
          totalQuestions={questions.length}
        />
      )}
    </div>
  );
}

export default Quiz;
