import { useCallback, useEffect, useRef, useState } from "react";
import { createBlock, fromSections, joinBlocks, splitBlocks, toSections } from "./blocks";
import { createSaver, loadContent } from "./saver";

const MAX_UNDO = 200;

const orEmpty = (blocks) => (blocks.length > 0 ? blocks : [createBlock("p")]);

const toState = ({ text, choices, takeaway, essential, explanation }) => ({
  text,
  choices,
  takeaway,
  essential: orEmpty(splitBlocks(essential)),
  explanation: toSections(splitBlocks(explanation)),
});

const toFiles = ({ essential, explanation, ...content }) => ({
  ...content,
  essential: joinBlocks(essential.filter(({ inner }) => inner)),
  explanation: joinBlocks(fromSections(explanation)),
});

// The texts of a question while they are edited: loads them, saves each change and
// keeps what is needed to undo.
export default function useContent(id, onEdit) {
  const [edition, setEdition] = useState(null);
  const [status, setStatus] = useState("loading");
  const saverRef = useRef(null);
  const loadedRef = useRef(null);

  useEffect(() => {
    let isCurrent = true;
    const setCurrentStatus = (value) => isCurrent && setStatus(value);
    loadContent(id).then(
      ({ version, ...files }) => {
        if (!isCurrent) return;
        saverRef.current = createSaver({ id, version, onStatus: setCurrentStatus });
        const content = toState(files);
        loadedRef.current = content;
        // `revision` changes when the texts on the page must be drawn again.
        setEdition({ content, past: [], group: null, revision: 0 });
        setStatus("saved");
      },
      () => setCurrentStatus("unavailable")
    );
    return () => {
      isCurrent = false;
      saverRef.current?.flush();
      saverRef.current = null;
    };
  }, [id]);

  const content = edition?.content;
  useEffect(() => {
    if (!content || content === loadedRef.current) return;
    loadedRef.current = content;
    const files = toFiles(content);
    saverRef.current?.save(files);
    onEdit(id, { ...files, reviewed: false });
  }, [content, id, onEdit]);

  // Changes of the same group, such as the letters typed in one text, are undone
  // together. `isRedrawn` is for a change that does not come from the text itself.
  const change = useCallback((update, group = null, isRedrawn = false) => {
    setEdition((current) => {
      const isSameGroup = group !== null && group === current.group;
      return {
        ...current,
        content: update(current.content),
        group,
        revision: current.revision + (isRedrawn ? 1 : 0),
        past: isSameGroup ? current.past : [...current.past, current.content].slice(-MAX_UNDO),
      };
    });
  }, []);

  const undo = () =>
    setEdition(({ past, revision }) => ({
      content: past.at(-1),
      past: past.slice(0, -1),
      group: null,
      revision: revision + 1,
    }));

  return {
    content,
    revision: edition?.revision,
    canUndo: Boolean(edition?.past.length),
    status,
    change,
    undo,
    retry: () => saverRef.current?.flush(),
  };
}
