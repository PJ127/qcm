import { expect, test } from "vitest";
import { getScore, isComplete, nextUnanswered } from "./quizState";

const questions = ["a", "b", "c"].map((id) => ({
  id,
  choices: [{ correct: false }, { correct: true }],
}));

test("the score counts each question once", () => {
  expect(getScore(questions, {})).toBe(0);
  expect(getScore(questions, { a: 1, b: 0, c: 1 })).toBe(2);
});

test("the quiz ends when every question has an answer", () => {
  expect(isComplete(questions, { c: 1 })).toBe(false);
  expect(isComplete(questions, { a: 0, b: 0, c: 1 })).toBe(true);
});

test("skipped questions come back after the last one", () => {
  expect(nextUnanswered(questions, { a: 1 }, 0)).toBe(1);
  expect(nextUnanswered(questions, { c: 1 }, 2)).toBe(0);
});
