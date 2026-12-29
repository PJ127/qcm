import { expect, test } from "vitest";
import { findSourceProblem, fromEditable, toEditable } from "./inlineHtml";

const edit = (html) => {
  const element = document.createElement("p");
  element.innerHTML = html;
  return element;
};

test("a source is a number while editing, and a link in the file", () => {
  const html = 'Un <em>fait</em><a href="https://a.org/?b=1&amp;c=2">Revue, 2020</a>.';
  const element = edit(toEditable(html));
  expect(element.querySelector("a")).toBeNull();
  expect(element.textContent).toBe("Un fait[…].");
  expect(fromEditable(element)).toBe(html);
});

test("what the browser adds is left out", () => {
  const element = edit(
    '<b>A</b> <i style="color: red">B</i> <span style="font-size: 9px">C</span><div>D</div><br>'
  );
  expect(fromEditable(element)).toBe("<strong>A</strong> <em>B</em> CD");
  expect(fromEditable(edit("<br>"))).toBe("");
  expect(fromEditable(edit("Un\nDeux\n"))).toBe("Un<br>Deux");
});

test("an address must lead to the document", () => {
  const check = (href, label = "Revue, 2020") => findSourceProblem({ href, label });
  expect(check("https://a.org/b")).toBeNull();
  expect(check("https://a.org/b", "")).toMatch("nom");
  expect(check("a.org/b")).toMatch("mal formée");
  expect(check("javascript:alert(1)")).toMatch("mal formée");
  expect(check("https://www.google.fr/url?q=a")).toMatch("Google");
});
