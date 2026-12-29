import { useCallback, useEffect, useRef, useState } from "react";
import { fromSections, plainText } from "./blocks";
import { request } from "./request";

const REFRESH_DELAY = 10_000;
const ANCHOR_DELAY = 600;
// A shorter beginning could be the one of several paragraphs.
const MIN_BEGINNING = 20;

const isAnchoredTo = (anchor, text) =>
  text === anchor || (anchor.length >= MIN_BEGINNING && text.startsWith(anchor));

export const isWaiting = ({ answer }) => !answer;
export const isOpen = ({ answer, decision }) => Boolean(answer) && !decision;

// The reviews of a question, each one with the `blockId` of its paragraph. `blockId`
// is `null` when the paragraph is gone.
export default function useReviews(questionId, content) {
  const address = `/__reviews/${encodeURIComponent(questionId)}`;
  const [{ reviews, isListening }, setState] = useState({
    reviews: [],
    isListening: false,
  });
  // The paragraph of each review, once found: it stays the same while it is edited.
  const blockIds = useRef(new Map());

  const refresh = useCallback(() => request(address).then(setState, () => {}), [address]);

  const hasWaiting = reviews.some(isWaiting);
  useEffect(() => {
    refresh();
    import.meta.hot?.on("reviews", refresh);
    return () => import.meta.hot?.off("reviews", refresh);
  }, [refresh]);

  // Tells whether Claude still listens.
  useEffect(() => {
    if (!hasWaiting) return;
    const timer = setInterval(refresh, REFRESH_DELAY);
    return () => clearInterval(timer);
  }, [hasWaiting, refresh]);

  const blocks = content ? fromSections(content.explanation) : [];
  const texts = new Map(blocks.map(({ id, inner }) => [id, plainText(inner)]));
  const placed = reviews
    .filter(({ decision }) => decision !== "replied")
    .map((review) => {
      if (review.target !== "block") return review;
      let blockId = blockIds.current.get(review.id);
      if (!blockId) {
        blockId = blocks.find(({ id }) => isAnchoredTo(review.anchor, texts.get(id)))?.id;
        if (blockId) blockIds.current.set(review.id, blockId);
      }
      return { ...review, blockId: texts.has(blockId) ? blockId : null };
    });

  // Keeps the anchors up to date, to find the paragraphs again after a reload.
  const moved = placed
    .filter(({ blockId, anchor }) => blockId && texts.get(blockId) !== anchor)
    .map(({ id, blockId }) => [id, texts.get(blockId)]);
  const movedKey = JSON.stringify(moved);
  useEffect(() => {
    const changes = JSON.parse(movedKey);
    if (changes.length === 0) return;
    const timer = setTimeout(async () => {
      for (const [id, anchor] of changes) {
        await request(`${address}/${id}`, "PATCH", { anchor }).catch(() => {});
      }
      refresh();
    }, ANCHOR_DELAY);
    return () => clearTimeout(timer);
  }, [movedKey, address, refresh]);

  const decide = async (id, decision) => {
    await request(`${address}/${id}`, "PATCH", { decision });
    await refresh();
  };

  const ask = async ({ target, blockId, html, comment, replyTo }) => {
    const anchor = blockId ? texts.get(blockId) : "";
    const body = { target, anchor, html, comment, replyTo };
    const { id } = await request(address, "POST", body);
    if (blockId) blockIds.current.set(id, blockId);
    if (replyTo) await decide(replyTo, "replied");
    else await refresh();
  };

  return { reviews: placed, isListening, ask, decide };
}
