import { plainText } from "./blocks";
import { findSourceProblem } from "./inlineHtml";

const YEAR = /\b(1[89]|20)\d{2}\b/g;

// What can be noticed in a paragraph without reading its sources.
export function findWarnings(html) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const links = [...body.querySelectorAll("a[href]")];
  const problems = links.map((link) =>
    findSourceProblem({
      href: link.getAttribute("href").trim(),
      label: link.textContent.trim(),
    })
  );
  links.forEach((link) => link.remove());
  const text = plainText(body.innerHTML);

  const warnings = [];
  if (problems.some(Boolean)) warnings.push("Source mal formée");
  if (/\d\s*%/.test(text) && !/\b(sur|pour)\s+\d/i.test(text)) {
    warnings.push("Pourcentage sans chiffres absolus");
  }
  if (links.length === 0 && /\d/.test(text.replace(YEAR, ""))) {
    warnings.push("Chiffre sans source");
  }
  return warnings;
}
