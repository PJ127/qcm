import { Fragment, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Sources } from "../Explanation";
import { prepareExplanation } from "../explanationHtml";
import ZoomableImage from "../ZoomableImage";
import {
  createBlock,
  fromSections,
  isBlank,
  joinBlocks,
  mapLists,
  plainText,
  toBlocks,
} from "./blocks";
import { findWarnings } from "./checks";
import { EditableHtml, EditableText } from "./Editable";
import {
  createSource,
  cutAtCaret,
  fromEditable,
  readSource,
  setSource,
  SOURCE_CLASS,
} from "./inlineHtml";
import Review from "./Review";
import ReviewDialog from "./ReviewDialog";
import SourceDialog from "./SourceDialog";
import Toolbar from "./Toolbar";
import { isOpen } from "./useReviews";

const TABS = ["L'essentiel", "Explication en détails", "Sources"];

const replaceIn = (list, id, ...blocks) =>
  list.some((block) => block.id === id)
    ? list.flatMap((block) => (block.id === id ? blocks : [block]))
    : list;

const moveCaretToEnd = (element) => {
  element.focus();
  const selection = window.getSelection();
  selection.selectAllChildren(element);
  selection.collapseToEnd();
};

const notifyInput = (element) => element.dispatchEvent(new InputEvent("input", { bubbles: true }));

// The page of a question where each text can be changed in place.
function EditableQuestion({
  question,
  questionNumber,
  totalQuestions,
  edition,
  reviewing,
  onImageClick,
  ref,
}) {
  const { content, revision, change } = edition;
  const { explanation } = content;
  const [openTab, setOpenTab] = useState(0);
  const [closedIds, setClosedIds] = useState(
    () => new Set(explanation.sections.slice(1).map(({ title }) => title.id))
  );
  const [target, setTarget] = useState(null); // The formatted text that has the focus.
  const [sourceDialog, setSourceDialog] = useState(null);
  const [reviewDialog, setReviewDialog] = useState(null);
  const pageRef = useRef(null);
  const focusRef = useRef(null); // What to focus once it is drawn.
  const shownReviewRef = useRef({ id: null, isDrawn: true });

  useLayoutEffect(() => {
    if (!focusRef.current) return;
    const { id, atEnd } = focusRef.current;
    const element = pageRef.current.querySelector(`[data-block="${id}"]`);
    focusRef.current = null;
    if (!element) return; // The page does not show a quote that repeats the takeaway.
    if (atEnd) moveCaretToEnd(element);
    else element.focus();
  });

  useLayoutEffect(() => {
    const { id, isDrawn } = shownReviewRef.current;
    if (isDrawn) return;
    shownReviewRef.current.isDrawn = true;
    const element = document.getElementById(`review-${id}`);
    element?.scrollIntoView?.({ block: "center" });
    element?.focus({ preventScroll: true });
  });

  const { sources } = prepareExplanation(joinBlocks(fromSections(explanation)));
  const src = question.explanationImage;
  const credit = question.credits[src];

  const isTakeaway = ({ tag, inner }) =>
    tag === "blockquote" && plainText(inner) === plainText(content.takeaway);

  const changeTakeaway = (takeaway, isRedrawn) =>
    change(
      (current) => {
        // The explanation may repeat the takeaway in a quote that the page never
        // shows. It would appear as soon as the two differ.
        const copy = plainText(current.takeaway);
        return {
          ...current,
          takeaway,
          explanation: mapLists(current.explanation, (list) =>
            list.filter(({ tag, inner }) => tag !== "blockquote" || plainText(inner) !== copy)
          ),
        };
      },
      isRedrawn ? null : "takeaway",
      isRedrawn
    );

  // Changes the paragraph `id`, wherever it is, into `blocks`.
  const replaceBlock = (id, blocks, group, isRedrawn) =>
    change(
      (current) => ({
        ...current,
        essential: replaceIn(current.essential, id, ...blocks),
        explanation: mapLists(current.explanation, (list) => replaceIn(list, id, ...blocks)),
      }),
      group,
      isRedrawn
    );

  const changeSections = (update, group, isRedrawn) =>
    change(
      (current) => ({
        ...current,
        explanation: {
          ...current.explanation,
          sections: update(current.explanation.sections),
        },
      }),
      group,
      isRedrawn
    );

  const changeTitle = (title, inner, group, isRedrawn) =>
    changeSections(
      (sections) =>
        sections.map((section) =>
          section.title.id === title.id ? { ...section, title: { ...title, inner } } : section
        ),
      group,
      isRedrawn
    );

  const toggleSection = (id) => {
    const next = new Set(closedIds);
    if (!next.delete(id)) next.add(id);
    setClosedIds(next);
  };

  const moveSection = (index, step) =>
    changeSections((sections) => {
      const moved = [...sections];
      moved.splice(index + step, 0, ...moved.splice(index, 1));
      return moved;
    });

  const addSection = () => {
    const section = { title: createBlock("h4"), blocks: [createBlock("p")] };
    focusRef.current = { id: section.title.id };
    changeSections((sections) => [...sections, section]);
  };

  const handleBlockKey = (event, block, list) => {
    const element = event.currentTarget;
    const isList = block.tag === "ul" || block.tag === "ol";
    if (event.key === "Enter" && !event.shiftKey && !isList) {
      event.preventDefault();
      const next = createBlock("p", cutAtCaret(element));
      const first = { ...block, inner: fromEditable(element) };
      focusRef.current = { id: next.id };
      replaceBlock(block.id, [first, next]);
    }
    const index = list.indexOf(block);
    if (event.key === "Backspace" && !block.inner && index > 0) {
      event.preventDefault();
      focusRef.current = { id: list[index - 1].id, atEnd: true };
      replaceBlock(block.id, []);
    }
  };

  const toggleQuote = (block) => {
    const tag = block.tag === "blockquote" ? "p" : "blockquote";
    focusRef.current = { id: block.id, atEnd: true };
    replaceBlock(block.id, [{ ...block, tag, open: `<${tag}>` }]);
  };

  const openSourceDialog = (element, source = null) => {
    const selection = window.getSelection();
    const range = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    setSourceDialog({ element, source, range });
  };

  const submitSource = (value) => {
    const { element, source, range } = sourceDialog;
    if (source) setSource(source, value);
    else if (range && element.contains(range.endContainer)) {
      range.collapse(false);
      range.insertNode(createSource(value));
    } else element.append(createSource(value));
    notifyInput(element);
    setSourceDialog(null);
  };

  const removeSource = () => {
    sourceDialog.source.remove();
    notifyInput(sourceDialog.element);
    setSourceDialog(null);
  };

  const { reviews, isListening, ask, decide } = reviewing;

  const findBlock = (id) =>
    [...content.essential, ...fromSections(explanation)].find((block) => block.id === id) ?? null;

  const acceptProposal = (review) => {
    const { proposal } = review.answer;
    if (review.target === "text" || review.target === "choices") {
      change((current) => ({ ...current, [review.target]: proposal }), null, true);
    } else if (review.target === "takeaway") {
      changeTakeaway(proposal, true);
    } else if (review.target === "essential") {
      const essential = toBlocks(proposal);
      change((current) => ({ ...current, essential }), null, true);
    } else {
      const block = findBlock(review.blockId);
      const section = explanation.sections.find(({ title }) => title === block);
      if (section) changeTitle(block, toBlocks(proposal)[0].inner, null, true);
      else {
        // The first paragraph takes the place of the old one, with its reviews.
        const [first, ...others] = toBlocks(proposal);
        const blocks = [{ ...first, id: block.id }, ...others];
        replaceBlock(block.id, blocks, null, true);
      }
    }
    decide(review.id, "accepted");
  };

  const readTarget = (name, blockId) => {
    if (name === "choices") return JSON.stringify(content.choices);
    if (name === "essential") return joinBlocks(content.essential);
    if (name === "block") return findBlock(blockId).inner;
    return content[name];
  };

  const openReviewDialog = (name, blockId, replyTo) =>
    setReviewDialog({ target: name, blockId, replyTo });

  const submitReview = (comment) => {
    const { target: name, blockId } = reviewDialog;
    return ask({ ...reviewDialog, comment, html: readTarget(name, blockId) });
  };

  const renderReview = (review, isLost = false) => (
    <Review
      key={review.id}
      review={review}
      isListening={isListening}
      onAccept={isLost ? undefined : () => acceptProposal(review)}
      onDecide={(decision) => decide(review.id, decision)}
      onReply={
        isLost ? undefined : () => openReviewDialog(review.target, review.blockId, review.id)
      }
    />
  );
  const renderReviews = (name, blockId) =>
    reviews
      .filter((review) => review.target === name && review.blockId === blockId)
      .map((review) => renderReview(review));

  // Their paragraph was removed, or written again outside the editor.
  const lostReviews = reviews.filter((review) => review.blockId === null && !review.decision);

  // In the order of the page.
  const blockIds = fromSections(explanation).map(({ id }) => id);
  const openReviews = [
    ...["text", "choices", "takeaway", "essential"].flatMap((name) =>
      reviews.filter(({ target: reviewed }) => reviewed === name)
    ),
    ...lostReviews,
    ...blockIds.flatMap((id) => reviews.filter(({ blockId }) => blockId === id)),
  ].filter(isOpen);
  const counts = [
    openReviews.filter(({ target: name }) => name === "essential").length,
    openReviews.filter(({ target: name }) => name === "block").length,
  ];

  useImperativeHandle(ref, () => ({
    showNextReview: () => {
      const last = openReviews.findIndex(({ id }) => id === shownReviewRef.current.id);
      const review = openReviews[(last + 1) % openReviews.length];
      shownReviewRef.current = { id: review.id, isDrawn: false };
      if (review.target === "essential") setOpenTab(0);
      if (review.target === "block") setOpenTab(1);
      const section = explanation.sections.find(({ blocks }) =>
        blocks.some(({ id }) => id === review.blockId)
      );
      // A new set draws the page again, even when nothing else changes.
      setClosedIds((ids) => new Set([...ids].filter((id) => id !== section?.title.id)));
    },
  }));

  const isShown = (block) => (block.inner === "" || !isBlank(block)) && !isTakeaway(block);

  const renderBlocks = (list, name = "block") =>
    list
      .filter(isShown)
      .map((block, _index, shown) => (
        <Fragment key={block.id}>
          <EditableHtml
            key={`${block.tag}-${revision}`}
            as={block.tag || "p"}
            data-block={block.id}
            data-target={name}
            data-sources={name === "block" || undefined}
            label="Paragraphe"
            html={block.inner}
            sources={sources}
            onChange={(inner) => replaceBlock(block.id, [{ ...block, inner }], block.id)}
            onKeyDown={(event) => handleBlockKey(event, block, shown)}
          />
          {name === "block" && (
            <>
              {findWarnings(block.inner).map((warning) => (
                <p key={warning} className="editor-warning">
                  {warning}
                </p>
              ))}
              {renderReviews("block", block.id)}
            </>
          )}
        </Fragment>
      ));

  const targetBlock = target && findBlock(target.dataset.block);
  const canQuote = targetBlock?.tag === "p" || targetBlock?.tag === "blockquote";

  const isBlockTarget = target?.dataset.target === "block";
  const canAsk = !isBlockTarget || Boolean(targetBlock?.inner);
  const askAboutTarget = () =>
    openReviewDialog(target.dataset.target, isBlockTarget ? targetBlock.id : undefined);

  const essentialTab = (
    <>
      <div className="prose">{renderBlocks(content.essential, "essential")}</div>
      {renderReviews("essential")}
      <ZoomableImage image={{ src, credit, alt: credit.alt }} onImageClick={onImageClick} />
    </>
  );

  const explanationTab = (
    <>
      {lostReviews.length > 0 && (
        <section aria-label="Remarques sans texte">
          <p>Ces remarques portent sur un texte supprimé ou réécrit :</p>
          {lostReviews.map((review) => renderReview(review, true))}
        </section>
      )}
      <div className="prose">{renderBlocks(explanation.intro)}</div>
      {explanation.sections.map(({ title, blocks }, index) => {
        const isOpen = !closedIds.has(title.id);
        const name = plainText(title.inner) || "sans titre";
        return (
          <section key={title.id} aria-label={name}>
            <div className="editor-section-title">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-label={isOpen ? "Replier la section" : "Déplier la section"}
                onClick={() => toggleSection(title.id)}
              >
                {isOpen ? "▼" : "➤"}
              </button>
              <EditableHtml
                key={revision}
                as="h3"
                data-block={title.id}
                data-target="block"
                data-sources
                label="Titre de la section"
                html={title.inner}
                sources={sources}
                onChange={(inner) => changeTitle(title, inner, title.id)}
                onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              />
              <button
                type="button"
                aria-label="Monter la section"
                disabled={index === 0}
                onClick={() => moveSection(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Descendre la section"
                disabled={index === explanation.sections.length - 1}
                onClick={() => moveSection(index, 1)}
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() =>
                  changeSections((sections) =>
                    sections.filter((section) => section.title.id !== title.id)
                  )
                }
              >
                Supprimer
              </button>
            </div>
            {renderReviews("block", title.id)}
            {isOpen && <div className="prose">{renderBlocks(blocks)}</div>}
          </section>
        );
      })}
      <button type="button" className="editor-add" onClick={addSection}>
        + Ajouter une section
      </button>
      <div className="prose">{renderBlocks(explanation.further)}</div>
    </>
  );

  const renderAskButton = (name, label) => (
    <button type="button" className="editor-ask-below" onClick={() => openReviewDialog(name)}>
      {label}
    </button>
  );

  const handleFocus = (event) => {
    setTarget(event.target.closest("[data-rich]"));
  };

  const handleClick = (event) => {
    const source = event.target.closest(`.${SOURCE_CLASS}`);
    if (source) openSourceDialog(source.closest("[data-rich]"), source);
  };

  return (
    <main
      id="question"
      ref={pageRef}
      className="question validated editor"
      onFocus={handleFocus}
      onBlur={() => setTarget(null)}
      onClick={handleClick}
    >
      <div className="question-main">
        <div className="question-heading">
          <p className="question-number">
            Question {questionNumber} sur {totalQuestions} · {question.title}
          </p>
          <EditableText
            key={revision}
            as="h1"
            label="Énoncé"
            text={content.text}
            onChange={(text) => change((current) => ({ ...current, text }), "text")}
          />
          {renderAskButton("text", "Faire vérifier l'énoncé")}
          {renderReviews("text")}
        </div>
        <div className="question-answer">
          <div className="choices" role="group" aria-label="Choix">
            {content.choices.map((choice, index) => (
              <div key={index} className="choice" data-result={choice.correct ? "right" : "other"}>
                <EditableText
                  key={revision}
                  className="choice-text"
                  label={`Choix ${index + 1}`}
                  text={choice.text}
                  onChange={(text) =>
                    change(
                      (current) => ({
                        ...current,
                        choices: current.choices.map((item, i) =>
                          i === index ? { ...item, text } : item
                        ),
                      }),
                      `choice-${index}`
                    )
                  }
                />
                <label className="editor-good">
                  <input
                    type="radio"
                    name="good-choice"
                    checked={choice.correct}
                    onChange={() =>
                      change((current) => ({
                        ...current,
                        choices: current.choices.map((item, i) => ({
                          ...item,
                          correct: i === index,
                        })),
                      }))
                    }
                  />
                  Bonne réponse
                </label>
              </div>
            ))}
          </div>
          {renderAskButton("choices", "Faire vérifier les choix")}
          {renderReviews("choices")}
          <aside className="takeaway editor-takeaway">
            <h2>À retenir, selon l'auteur</h2>
            <EditableHtml
              key={revision}
              data-target="takeaway"
              label="Message à retenir"
              html={content.takeaway}
              onChange={(html) => changeTakeaway(html)}
            />
          </aside>
          {renderReviews("takeaway")}
        </div>
      </div>
      <div className="question-side">
        <div className="explanation">
          <div className="explanation-tabs" role="tablist" aria-label="Explication">
            {TABS.map((title, index) => (
              <button
                key={title}
                type="button"
                role="tab"
                aria-selected={index === openTab}
                onClick={() => setOpenTab(index)}
              >
                {title}
                {counts[index] > 0 && <span className="editor-count"> {counts[index]}</span>}
              </button>
            ))}
          </div>
          <div role="tabpanel" aria-label={TABS[openTab]}>
            {openTab === 0 && essentialTab}
            {openTab === 1 && explanationTab}
            {openTab === 2 && <Sources sources={sources} />}
          </div>
        </div>
      </div>
      {target && (
        <Toolbar
          target={target}
          onQuote={canQuote ? () => toggleQuote(targetBlock) : undefined}
          onSource={target.dataset.sources ? () => openSourceDialog(target) : undefined}
          onAsk={canAsk ? askAboutTarget : undefined}
        />
      )}
      {reviewDialog && (
        <ReviewDialog
          isReply={Boolean(reviewDialog.replyTo)}
          onSubmit={submitReview}
          onClose={() => setReviewDialog(null)}
        />
      )}
      {sourceDialog && (
        <SourceDialog
          source={sourceDialog.source && readSource(sourceDialog.source)}
          onSubmit={submitSource}
          onRemove={removeSource}
          onClose={() => setSourceDialog(null)}
        />
      )}
    </main>
  );
}

export default EditableQuestion;
