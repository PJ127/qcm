import DOMPurify from "dompurify";
import { isOpen, isWaiting } from "./useReviews";

const DECISIONS = {
  accepted: "✓ Proposition acceptée",
  refused: "Proposition refusée",
  read: "Remarque lue",
};

function Proposal({ proposal }) {
  if (Array.isArray(proposal)) {
    return (
      <ul>
        {proposal.map(({ text, correct }, index) => (
          <li key={index}>
            {text}
            {correct && <strong> (bonne réponse)</strong>}
          </li>
        ))}
      </ul>
    );
  }
  return <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(proposal) }} />;
}

// What Claude says about a text, below it.
function Review({ review, isListening, onAccept, onDecide, onReply }) {
  const { comment, answer, decision } = review;

  if (isWaiting(review)) {
    return (
      <div className="editor-review" role="status">
        {comment && <p>Votre question : {comment}</p>}
        <p className="editor-waiting">
          {isListening
            ? "Claude vérifie ce texte…"
            : "En attente : aucune session Claude Code n'est à l'écoute."}
        </p>
      </div>
    );
  }

  if (!isOpen(review)) {
    return (
      <p className="editor-decision">
        {DECISIONS[decision]}
        <button type="button" onClick={() => onDecide(null)}>
          Revoir la remarque
        </button>
      </p>
    );
  }

  const { verdict, message, sources, proposal } = answer;
  return (
    <section
      id={`review-${review.id}`}
      tabIndex={-1}
      className="editor-review"
      data-verdict={verdict}
      aria-label={`Remarque de Claude : ${verdict}`}
    >
      <strong className="editor-verdict">{verdict}</strong>
      {comment && <p>Votre question : {comment}</p>}
      <p>{message}</p>
      {proposal && (
        <div className="editor-proposal">
          <strong>Proposition</strong>
          <Proposal proposal={proposal} />
        </div>
      )}
      {sources.length > 0 && (
        <p>
          Sources ouvertes :{" "}
          {sources.map(({ label, href }, index) => (
            <span key={href}>
              {index > 0 && " ; "}
              <a href={href} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            </span>
          ))}
        </p>
      )}
      <div className="editor-actions">
        {proposal ? (
          <>
            {onAccept && (
              <button type="button" className="editor-accept" onClick={onAccept}>
                Accepter
              </button>
            )}
            <button type="button" onClick={() => onDecide("refused")}>
              Refuser
            </button>
          </>
        ) : (
          <button type="button" onClick={() => onDecide("read")}>
            J'ai lu
          </button>
        )}
        {onReply && (
          <button type="button" onClick={onReply}>
            Répondre
          </button>
        )}
      </div>
    </section>
  );
}

export default Review;
