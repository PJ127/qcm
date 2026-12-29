import { expect, test } from "vitest";
import { findWarnings } from "./checks";

const link = '<a href="https://example.org/a">Revue, 2020</a>';

test.each([
  ["Un texte sans chiffre.", []],
  ["En 2012, un essai.", []],
  ["Il y a eu 9 morts.", ["Chiffre sans source"]],
  [`Il y a eu 9 morts${link}.`, []],
  [`Une hausse de 50 %${link}.`, ["Pourcentage sans chiffres absolus"]],
  [`9 morts sur 3 036 (0,3 %)${link}.`, []],
  ['Un essai<a href="exemple">Revue</a>.', ["Source mal formée"]],
])("%s", (html, warnings) => {
  expect(findWarnings(html)).toEqual(warnings);
});
