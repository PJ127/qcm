import DOMPurify from "dompurify";

const SECTION_TITLE = "h4, .explanation-question";

const plainText = (html) =>
  DOMPurify.sanitize(html, { RETURN_DOM: true })
    .textContent.replace(/\s+/g, " ")
    .trim();

// Turns the links into numbered notes, and returns the list of sources. Two links
// to the same address share one number.
function numberLinks(body) {
  const sources = [];
  for (const link of body.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href").trim();
    let index = sources.findIndex((source) => source.href === href);
    if (index === -1) {
      index = sources.push({ href, label: link.textContent.trim() }) - 1;
    }
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = sources[index].label;
    link.innerHTML = `<sup>[${index + 1}]</sup>`;
  }
  return sources;
}

// Puts the images of each paragraph below it, so that they no longer cut a sentence.
function moveImagesBelow(body, credits) {
  for (const block of [...body.children]) {
    const images = [...block.querySelectorAll("img")];
    if (images.length === 0) continue;
    const figures = document.createElement("div");
    figures.className = "explanation-figures";
    for (const image of images) {
      image.removeAttribute("width");
      image.removeAttribute("height");
      image.setAttribute("role", "button");
      image.tabIndex = 0;
      image.alt = credits[image.getAttribute("src")]?.alt ?? "";
      figures.append(image);
    }
    block.after(figures);
  }
}

// Cuts an explanation into what the page shows: an introduction, sections to
// unfold, the closing "Pour aller plus loin" and the sources. The quote that
// repeats the takeaway is left out.
export function prepareExplanation(html, takeaway = "", credits = {}) {
  const body = DOMPurify.sanitize(html, { RETURN_DOM: true });
  const sources = numberLinks(body);

  for (const quote of body.querySelectorAll("blockquote")) {
    if (plainText(quote.innerHTML) === plainText(takeaway)) quote.remove();
  }
  moveImagesBelow(body, credits);

  const sections = [];
  let intro = "";
  let further = "";
  for (const node of body.childNodes) {
    const text = node.textContent.trim();
    const isEmpty = !text && !node.querySelector?.("img");
    if (isEmpty) continue;
    const content = node.outerHTML ?? node.textContent;
    if (node.matches?.(SECTION_TITLE)) {
      // A title may hold a link to a source.
      sections.push({ title: node.innerHTML, html: "" });
    } else if (text.startsWith("Pour aller plus loin")) further += content;
    else if (sections.length > 0) sections.at(-1).html += content;
    else intro += content;
  }
  return { intro, sections, further, sources };
}
