import DOMPurify from "dompurify";

// Turns the links of an explanation into numbered notes, and returns the list of
// sources. Two links to the same address share one number.
export function prepareExplanation(html) {
  const body = DOMPurify.sanitize(html, { RETURN_DOM: true });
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

  for (const image of body.querySelectorAll("img")) {
    image.setAttribute("role", "button");
    image.tabIndex = 0;
    if (!image.alt) image.alt = "Agrandir l'illustration";
  }

  return { html: body.innerHTML, sources };
}
