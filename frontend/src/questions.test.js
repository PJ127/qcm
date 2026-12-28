// @vitest-environment node
import fs from "node:fs";
import { expect, test } from "vitest";
import { readQuestions } from "../questionsPlugin.js";

const questions = readQuestions("content/questions");

test.each(questions)("$id only uses images that exist", (question) => {
  const inText = [...question.explanation.matchAll(/<img[^>]*src="([^"]+)"/g)];
  const images = [
    question.image,
    question.explanationImage,
    ...inText.map((match) => match[1]),
  ];
  for (const image of images) {
    expect(fs.existsSync(`public/${image}`), image).toBe(true);
  }
});
