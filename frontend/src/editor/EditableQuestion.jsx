import { useLayoutEffect, useRef, useState } from "react";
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
} from "./blocks";
import { EditableHtml, EditableText } from "./Editable";
import {
  createSource,
  cutAtCaret,
  fromEditable,
  readSource,
  setSource,
  SOURCE_CLASS,
} from "./inlineHtml";
import SourceDialog from "./SourceDialog";
import Toolbar from "./Toolbar";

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

const notifyInput = (element) =>
  element.dispatchEvent(new InputEvent("input", { bubbles: true }));

// The page of a question where each text can be changed in place.
function EditableQuestion({
  question,
  questionNumber,
  totalQuestions,
  edition,
  onImageClick,
}) {
  const { content, revision, change } = edition;
  const { explanation } = content;
  const [openTab, setOpenTab] = useState(0);
  const [closedIds, setClosedIds] = useState(
    () => new Set(explanation.sections.slice(1).map(({ title }) => title.id))
  );
  const [target, setTarget] = useState(null); // The formatted text that has the focus.
  const [sourceDialog, setSourceDialog] = useState(null);
  const pageRef = useRef(null);
  const focusRef = useRef(null); // What to focus once it is drawn.

  useLayoutEffect(() => {
    if (!focusRef.current) return;
    const { id, atEnd } = focusRef.current;
    const element = pageRef.current.querySelector(`[data-block="${id}"]`);
    focusRef.current = null;
    if (atEnd) moveCaretToEnd(element);
    else element?.focus();
  });

  const { sources } = prepareExplanation(joinBlocks(fromSections(explanation)));
  const src = question.explanationImage;
  const credit = question.credits[src];

  const isTakeaway = ({ tag, inner }) =>
    tag === "blockquote" && plainText(inner) === plainText(content.takeaway);

  const changeTakeaway = (takeaway) =>
    change((current) => {
      // The explanation may repeat the takeaway in a quote that the page never
      // shows. It would appear as soon as the two differ.
      const copy = plainText(current.takeaway);
      return {
        ...current,
        takeaway,
        explanation: mapLists(current.explanation, (list) =>
          list.filter(
            ({ tag, inner }) => tag !== "blockquote" || plainText(inner) !== copy
          )
        ),
      };
    }, "takeaway");

  // Changes the paragraph `id`, wherever it is, into `blocks`.
  const replaceBlock = (id, blocks, group) =>
    change(
      (current) => ({
        ...current,
        essential: replaceIn(current.essential, id, ...blocks),
        explanation: mapLists(current.explanation, (list) =>
          replaceIn(list, id, ...blocks)
        ),
      }),
      group
    );

  const changeSections = (update, group) =>
    change(
      (current) => ({
        ...current,
        explanation: {
          ...current.explanation,
          sections: update(current.explanation.sections),
        },
      }),
      group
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

  const renderBlocks = (list, hasSources = true) =>
    list
      .filter((block) => (block.inner === "" || !isBlank(block)) && !isTakeaway(block))
      .map((block) => (
        <EditableHtml
          key={`${block.id}-${block.tag}-${revision}`}
          as={block.tag || "p"}
          data-block={block.id}
          data-sources={hasSources || undefined}
          label="Paragraphe"
          html={block.inner}
          sources={sources}
          onChange={(inner) =>
            replaceBlock(block.id, [{ ...block, inner }], block.id)
          }
          onKeyDown={(event) => handleBlockKey(event, block, list)}
        />
      ));

  const findBlock = (id) =>
    [...content.essential, ...fromSections(explanation)].find(
      (block) => block.id === id
    ) ?? null;
  const targetBlock = target && findBlock(target.dataset.block);
  const canQuote =
    targetBlock?.tag === "p" || targetBlock?.tag === "blockquote";

  const essentialTab = (
    <>
      <div className="prose">{renderBlocks(content.essential, false)}</div>
      <ZoomableImage
        image={{ src, credit, alt: credit.alt }}
        onImageClick={onImageClick}
      />
    </>
  );

  const explanationTab = (
    <>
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
                data-sources
                label="Titre de la section"
                html={title.inner}
                sources={sources}
                onChange={(inner) =>
                  changeSections(
                    (sections) =>
                      sections.map((section) =>
                        section.title.id === title.id
                          ? { ...section, title: { ...title, inner } }
                          : section
                      ),
                    title.id
                  )
                }
                onKeyDown={(event) =>
                  event.key === "Enter" && event.preventDefault()
                }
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
            onChange={(text) =>
              change((current) => ({ ...current, text }), "text")
            }
          />
        </div>
        <div className="question-answer">
          <div className="choices" role="group" aria-label="Choix">
            {content.choices.map((choice, index) => (
              <div
                key={index}
                className="choice"
                data-result={choice.correct ? "right" : "other"}
              >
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
          <aside className="takeaway editor-takeaway">
            <h2>À retenir, selon l'auteur</h2>
            <EditableHtml
              key={revision}
              label="Message à retenir"
              html={content.takeaway}
              onChange={changeTakeaway}
            />
          </aside>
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
          onSource={
            target.dataset.sources ? () => openSourceDialog(target) : undefined
          }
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
