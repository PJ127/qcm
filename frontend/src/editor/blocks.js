// An explanation is a list of blocks: titles, paragraphs, quotes, lists. Each one
// keeps its HTML as written in the file, so that saving only changes what was edited.
const BLOCK = /<(p|h4|blockquote|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/g;

let lastId = 0;

export const createBlock = (tag, inner = "", open = tag && `<${tag}>`) => ({
  id: `block-${++lastId}`,
  tag,
  open,
  inner,
});

export function splitBlocks(html) {
  const blocks = [];
  let end = 0;
  const addText = (text) => {
    if (text.trim()) blocks.push(createBlock("", text.trim()));
  };
  for (const match of html.matchAll(BLOCK)) {
    const [whole, tag, inner] = match;
    addText(html.slice(end, match.index));
    const open = whole.slice(0, whole.indexOf(">") + 1);
    blocks.push(createBlock(tag, inner, open));
    end = match.index + whole.length;
  }
  addText(html.slice(end));
  return blocks;
}

export const joinBlocks = (blocks) =>
  blocks.map(({ tag, open, inner }) => open + inner + (tag && `</${tag}>`)).join("\n");

// A text may be given as paragraphs or as the inside of a single one.
export const toBlocks = (html) =>
  /<(p|h4|blockquote|ul|ol)\b/.test(html) ? splitBlocks(html) : [createBlock("p", html)];

export function plainText(html) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  return body.textContent.replace(/\s+/g, " ").trim();
}

export const isBlank = ({ inner }) => !plainText(inner) && !inner.includes("<img");

// Same rules as `prepareExplanation`, which cuts the page for the reader.
const isTitle = ({ tag, open }) => tag === "h4" || open.includes("explanation-question");

export function toSections(blocks) {
  const intro = [];
  const sections = [];
  const further = [];
  for (const block of blocks) {
    if (isTitle(block)) sections.push({ title: block, blocks: [] });
    else if (plainText(block.inner).startsWith("Pour aller plus loin")) {
      further.push(block);
    } else (sections.at(-1)?.blocks ?? intro).push(block);
  }
  return { intro, sections, further };
}

// Leaves out the paragraphs and the sections that were added and never written.
export function fromSections({ intro, sections, further }) {
  const isWritten = ({ inner }) => inner !== "";
  return [
    ...intro.filter(isWritten),
    ...sections.flatMap(({ title, blocks }) => {
      const written = blocks.filter(isWritten);
      return title.inner || written.length > 0 ? [title, ...written] : [];
    }),
    ...further.filter(isWritten),
  ];
}

// Applies `update` to each list of paragraphs. It returns the same list when it has
// nothing to do there.
export const mapLists = ({ intro, sections, further }, update) => ({
  intro: update(intro),
  sections: sections.map((section) => ({
    ...section,
    blocks: update(section.blocks),
  })),
  further: update(further),
});
