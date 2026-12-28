// @vitest-environment node
import fs from "node:fs";
import { expect, test } from "vitest";
import { imagesOf, readImages, readQuestions } from "../questionsPlugin.js";

const questions = readQuestions("content/questions");
const images = readImages("content/questions");

test.each(questions)("$id only uses images that exist", (question) => {
  for (const image of imagesOf(question)) {
    expect(fs.existsSync(`public/${image}`), image).toBe(true);
  }
});

test("every image has a description and a source, and is cleared or says what is left to do", () => {
  for (const [name, image] of Object.entries(images)) {
    expect(image.alt, name).toBeTruthy();
    expect(image.source, name).toBeTruthy();
    if (image.cleared) expect(image.license, name).toBeTruthy();
    else expect(image.todo, name).toBeTruthy();
  }
});

// Everything in `public/` goes online, even when no page shows it.
test("public/ only holds the images of the questions and the logos", () => {
  const used = questions.flatMap(imagesOf);
  const logos = ["logo-pqv.webp", "logo-pqv-petit.png"];
  const expected = [...new Set([...used, ...logos])].sort();
  expect(fs.readdirSync("public").sort()).toEqual(expected);
  expect(Object.keys(images).sort()).toEqual([...new Set(used)].sort());
});

test.each(questions)("$id links to documents, not to Google", (question) => {
  const html = question.explanation + question.takeaway;
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  for (const link of links) {
    // `ved` and `usg` are what a copied Google result leaves in an address.
    expect(link).not.toMatch(/google\.[a-z.]+\/url|[?&;](ved|usg)=/);
  }
});
