import { expect, test } from "vitest";
import { prepareExplanation } from "./explanationHtml";

test("links become numbered notes, one per address", () => {
  const { html, sources } = prepareExplanation(
    '<p>x<a href=" https://a.fr/">A</a> y<a href="https://b.fr/">B</a> z<a href="https://a.fr/">A</a></p>'
  );
  expect(sources).toEqual([
    { href: "https://a.fr/", label: "A" },
    { href: "https://b.fr/", label: "B" },
  ]);
  expect(html.match(/\[\d\]/g)).toEqual(["[1]", "[2]", "[1]"]);
});

test("scripts are removed", () => {
  const { html } = prepareExplanation(
    '<p>ok<script>alert(1)</script><img src="x" onerror="alert(1)"></p>'
  );
  expect(html).toContain("ok");
  expect(html).not.toMatch(/script|onerror/);
});
