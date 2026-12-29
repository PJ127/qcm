import DOMPurify from "dompurify";

const RENAMED = { B: "strong", I: "em" };
const KEPT = new Set(["A", "BR", "EM", "IMG", "LI", "OL", "P", "STRONG", "SUB", "SUP", "UL"]);

export const SOURCE_CLASS = "editor-source";

// While a text is edited, a source is a small number that cannot be typed in.
export function createSource({ href, label }) {
  const source = document.createElement("span");
  source.className = SOURCE_CLASS;
  source.contentEditable = "false";
  source.setAttribute("contenteditable", "false");
  setSource(source, { href, label });
  return source;
}

export function setSource(source, { href, label }) {
  source.dataset.href = href;
  source.dataset.label = label;
  source.title = label;
  source.textContent = "[…]";
}

export const readSource = ({ dataset }) => ({
  href: dataset.href,
  label: dataset.label,
});

// From the HTML of a file to what the page lets edit.
export function toEditable(html) {
  const body = DOMPurify.sanitize(html, { RETURN_DOM: true });
  for (const link of body.querySelectorAll("a[href]")) {
    link.replaceWith(
      createSource({
        href: link.getAttribute("href").trim(),
        label: link.textContent.trim(),
      })
    );
  }
  return body.innerHTML;
}

const isUnderlined = (element) =>
  element.tagName === "SPAN" && /underline/.test(element.style.textDecoration);

// The way back. The browser adds tags and styles of its own while one types: only
// those that the questions use are kept.
export function fromEditable(element) {
  const copy = element.cloneNode(true);
  for (const source of copy.querySelectorAll(`.${SOURCE_CLASS}`)) {
    const { href, label } = readSource(source);
    const link = document.createElement("a");
    link.setAttribute("href", href);
    link.textContent = label;
    source.replaceWith(link);
  }
  for (const child of [...copy.querySelectorAll("*")].reverse()) {
    if (KEPT.has(child.tagName) || isUnderlined(child)) continue;
    const name = RENAMED[child.tagName];
    if (name) {
      const renamed = document.createElement(name);
      renamed.append(...child.childNodes);
      child.replaceWith(renamed);
    } else child.replaceWith(...child.childNodes);
  }
  // In a paragraph, the browser writes a line break as it is.
  if (!copy.matches("ul, ol") && !copy.querySelector("p, li")) {
    copy.innerHTML = copy.innerHTML.trimEnd().replaceAll("\n", "<br>");
  }
  if (!copy.textContent.trim() && !copy.querySelector("img")) return "";
  return copy.innerHTML.replace(/(<br>)+$/, "");
}

// Cuts the text at the caret: what follows leaves the element and is returned.
export function cutAtCaret(element) {
  const range = window.getSelection().getRangeAt(0);
  range.deleteContents();
  range.setEnd(element, element.childNodes.length);
  const rest = document.createElement("div");
  rest.append(range.extractContents());
  return fromEditable(rest);
}

// What is wrong with a source, or `null`.
export function findSourceProblem({ href, label }) {
  if (!label) return "Indiquez le nom de la source.";
  const url = URL.canParse(href) ? new URL(href) : null;
  if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) {
    return "Cette adresse est mal formée : elle doit commencer par https://";
  }
  // Same rule as in questions.test.js.
  if (/google\.[a-z.]+\/url|[?&;](ved|usg)=/.test(href)) {
    return "C'est une adresse copiée depuis Google : mettez celle du document.";
  }
  return null;
}
