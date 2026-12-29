import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Question from "./Question";
import QuestionBar from "./QuestionBar";
import Result from "./Result";
import {
  getScore,
  isComplete,
  isCorrect,
  nextUnanswered,
} from "./quizState";

// Only the development server has the editor: the published site does not hold it.
const Editor = import.meta.env.DEV
  ? lazy(() => import("./editor/Editor.jsx"))
  : null;

function Quiz({ questions: initialQuestions, onImageClick }) {
  const [questions, setQuestions] = useState(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResult, setShowResult] = useState(false);
  const [attempt, setAttempt] = useState(0); // Changes when an answer is taken back.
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

  const handleEdit = useCallback((id, content) => {
    setQuestions((current) =>
      current.map((item) => (item.id === id ? { ...item, ...content } : item))
    );
  }, []);

  // Shows the page as it is before or after the answer, without having to answer.
  const handlePreview = (isAnswered) => {
    const { [question.id]: answer, ...others } = answers;
    if (isAnswered) {
      const good = question.choices.findIndex((choice) => choice.correct);
      setAnswers({ ...others, [question.id]: answer ?? good });
    } else {
      setAnswers(others);
      setAttempt(attempt + 1);
    }
  };

  const page = (
    <Question
      key={`${question.id}-${attempt}`}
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
  );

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
      ) : Editor ? (
        <Suspense fallback={page}>
          <Editor
            question={question}
            questionNumber={currentIndex + 1}
            totalQuestions={questions.length}
            onEdit={handleEdit}
            isAnswered={question.id in answers}
            onPreview={handlePreview}
            onImageClick={onImageClick}
          >
            {page}
          </Editor>
        </Suspense>
      ) : (
        page
      )}
    </div>
  );
}

export default Quiz;
