import { expect, test } from "vitest";
import { imagesOf, readQuestions } from "../questionsPlugin.js";
import { prepareExplanation } from "./explanationHtml";

const toBody = (html) => {
  const body = document.createElement("div");
  body.innerHTML = html;
  // Keeps the last word of a block apart from the first word of the next one.
  body.querySelectorAll("p, h4, li").forEach((block) => block.append(" "));
  return body;
};
const words = (body) => body.textContent.match(/[\p{L}\p{N}]+/gu) ?? [];

test.each(readQuestions("content/questions"))(
  "the page shows the whole explanation of $id",
  (question) => {
    const { intro, sections, further } = prepareExplanation(
      question.explanation,
      question.takeaway
    );
    const shown = toBody(
      [intro, ...sections.map(({ title, html }) => `<p>${title}</p>${html}`), further].join(" ")
    );
    const original = toBody(question.explanation);
    const quotes = original.querySelectorAll("blockquote");
    if (shown.querySelectorAll("blockquote").length < quotes.length) {
      quotes[0].remove();
    }
    for (const body of [shown, original]) {
      body.querySelectorAll("a").forEach((link) => link.remove());
    }
    expect(words(shown).sort()).toEqual(words(original).sort());

    const sources = [...shown.querySelectorAll("img")].map((image) =>
      image.getAttribute("src")
    );
    expect(new Set(sources)).toEqual(
      new Set(imagesOf(question).filter((name) => question.explanation.includes(name)))
    );
  }
);
