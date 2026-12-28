import "./Result.css";

function Result({ score, total }) {
  const percentage = Math.round((score / total) * 100);

  return (
    <main id="question" className="result">
      <h1 tabIndex={-1}>Quiz terminé !</h1>
      <p className="result-score">
        {score} / {total}
      </p>
      <p>Vous avez obtenu {percentage} % de bonnes réponses</p>
    </main>
  );
}

export default Result;
