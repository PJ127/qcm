import { expect, test } from "vitest";
import { readQuestions } from "../../questionsPlugin.js";
import { fromSections, joinBlocks, splitBlocks, toSections } from "./blocks";

test.each(readQuestions("content/questions"))(
  "$id is not altered by opening it",
  ({ explanation }) => {
    const sections = toSections(splitBlocks(explanation));
    expect(`${joinBlocks(fromSections(sections))}\n`).toBe(explanation);
  }
);

test("a section that was added but not written is not saved", () => {
  const { intro, sections, further } = toSections(
    splitBlocks("<p>A</p>\n<h4>T</h4>\n<p></p>\n<h4></h4>\n<p></p>\n<p>Pour aller plus loin</p>")
  );
  expect(joinBlocks(fromSections({ intro, sections, further }))).toBe(
    "<p>A</p>\n<h4>T</h4>\n<p>Pour aller plus loin</p>"
  );
});
