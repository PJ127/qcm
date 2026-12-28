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

test.each(questions)("$id links to documents, not to Google", (question) => {
  const html = question.explanation + question.takeaway;
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  for (const link of links) {
    // `ved` and `usg` are what a copied Google result leaves in an address.
    expect(link).not.toMatch(/google\.[a-z.]+\/url|[?&;](ved|usg)=/);
  }
});
