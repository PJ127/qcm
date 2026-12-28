import { expect, test } from "vitest";
import { prepareExplanation } from "./explanationHtml";

test("links become numbered notes, one per address", () => {
  const { intro, sources } = prepareExplanation(
    '<p>x<a href=" https://a.fr/">A</a> y<a href="https://b.fr/">B</a> z<a href="https://a.fr/">A</a></p>'
  );
  expect(sources).toEqual([
    { href: "https://a.fr/", label: "A" },
    { href: "https://b.fr/", label: "B" },
  ]);
  expect(intro.match(/\[\d\]/g)).toEqual(["[1]", "[2]", "[1]"]);
});

test("scripts are removed", () => {
  const { intro } = prepareExplanation(
    '<p>ok<script>alert(1)</script><img src="x" onerror="alert(1)"></p>'
  );
  expect(intro).toContain("ok");
  expect(intro).not.toMatch(/script|onerror/);
});

test("titles open sections, and the last paragraph stays out of them", () => {
  const { intro, sections, further } = prepareExplanation(
    '<p>a</p><h4>T1</h4><p>b</p><p>&nbsp;</p><p class="explanation-question">T2</p><p>c</p><p>Pour aller plus loin, d</p>'
  );
  expect(intro).toBe("<p>a</p>");
  expect(sections).toEqual([
    { title: "T1", html: "<p>b</p>" },
    { title: "T2", html: "<p>c</p>" },
  ]);
  expect(further).toBe("<p>Pour aller plus loin, d</p>");
});

test("only the quote that repeats the takeaway is left out", () => {
  const { intro } = prepareExplanation(
    "<blockquote>Le  <em>message</em></blockquote><blockquote>Autre</blockquote>",
    "Le message"
  );
  expect(intro).toBe("<blockquote>Autre</blockquote>");
});

test("images go below their paragraph", () => {
  const { intro } = prepareExplanation(
    '<p>20 %<img src="a.png" width="40">.</p><p>suite</p>',
    "",
    { "a.png": { alt: "Une courbe" } }
  );
  expect(intro).toMatch(
    /^<p>20 %\.<\/p><div class="explanation-figures"><img src="a.png"[^>]*><\/div><p>suite<\/p>$/
  );
  expect(intro).not.toContain("width");
  expect(intro).toContain('alt="Une courbe"');
});
