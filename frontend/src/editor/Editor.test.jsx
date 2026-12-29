import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Quiz from "../Quiz";

const texts = {
  text: "Énoncé",
  choices: [
    { text: "1920", correct: false },
    { text: "1968", correct: true },
  ],
  explanation:
    "<p>Début</p>\n<blockquote>Message</blockquote>\n<h4>Un</h4>\n<p>Texte 1</p>\n<h4>Deux</h4>\n<p>Texte 2</p>",
  essential: "",
  takeaway: "Message",
};
const question = {
  ...texts,
  id: "01-a",
  title: "Rougeole",
  image: "a.png",
  explanationImage: "a.png",
  credits: { "a.png": { source: "A", alt: "" } },
};

let saved, reviews, sent;
beforeEach(async () => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  window.scrollTo = vi.fn();
  saved = [];
  sent = [];
  const answer = { verdict: "Faux", message: "Non.", sources: [] };
  const review = { target: "block", anchor: "Texte 1", comment: "" };
  reviews = [
    { ...review, id: "r1", answer: { ...answer, proposal: "<p>Vrai 1</p>\n<p>Vrai 2</p>" } },
    { ...review, id: "r2", anchor: "Texte disparu", answer },
    { ...review, id: "r3", target: "text", anchor: "", answer },
    { ...review, id: "r4", anchor: "Deux", answer: { ...answer, proposal: "<h4>Trois</h4>" } },
  ];
  vi.stubGlobal("fetch", async (url, options) => {
    if (url.startsWith("/__reviews")) {
      if (!options) return Response.json({ reviews, isListening: false });
      const body = JSON.parse(options.body);
      sent.push([options.method, url, body]);
      if (options.method === "POST") reviews = [...reviews, { ...body, id: "new" }];
      else {
        const id = url.split("/").at(-1);
        reviews = reviews.map((item) => (item.id === id ? { ...item, ...body } : item));
      }
      return Response.json({ id: "new" });
    }
    if (options) saved.push(JSON.parse(options.body));
    return Response.json(options ? { version: "2" } : { ...texts, version: "1" });
  });
  render(<Quiz questions={[question]} onImageClick={() => {}} />);
  fireEvent.click(await screen.findByRole("button", { name: "Modifier" }));
  await screen.findByRole("textbox", { name: "Énoncé" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const type = (element, text) => {
  element.textContent = text;
  fireEvent.input(element);
};
// Without a layout, the toolbar is hidden: it has no accessible name.
const tool = (name) => screen.queryByText(name, { selector: ".editor-toolbar button" });
const box = (name) => screen.getByRole("textbox", { name });
const lastSave = async () => {
  await waitFor(() => expect(saved).not.toHaveLength(0), { timeout: 2000 });
  return saved.at(-1);
};

test("opening a question saves nothing", async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(saved).toEqual([]);
});

test("a change is saved, and the reader's page shows it", async () => {
  type(box("Énoncé"), "Nouvel énoncé");
  fireEvent.click(screen.getAllByRole("radio")[0]);
  fireEvent.click(screen.getByRole("button", { name: /^Après/ }));
  screen.getByRole("heading", { name: "Nouvel énoncé" });
  screen.getByText("Votre réponse, juste");
  const content = await lastSave();
  expect(content.text).toBe("Nouvel énoncé");
  expect(content.choices.map(({ correct }) => correct)).toEqual([true, false]);
  expect(content.explanation).toBe(texts.explanation);
  expect(content.version).toBe("1");
});

test("a new takeaway drops its old copy in the explanation", async () => {
  type(box("Message à retenir"), "Autre");
  const content = await lastSave();
  expect(content.takeaway).toBe("Autre");
  expect(content.explanation).not.toContain("blockquote");
});

test("sections can be moved, removed and restored", async () => {
  fireEvent.click(screen.getByRole("tab", { name: /Explication en détails/ }));
  const titles = () =>
    screen
      .getAllByRole("textbox", { name: "Titre de la section" })
      .map((title) => title.textContent);
  fireEvent.click(screen.getAllByRole("button", { name: "Descendre la section" })[0]);
  expect(titles()).toEqual(["Deux", "Un"]);
  fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]);
  expect(titles()).toEqual(["Un"]);
  fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
  expect(titles()).toEqual(["Deux", "Un"]);
  expect((await lastSave()).explanation).toContain(
    "<h4>Deux</h4>\n<p>Texte 2</p>\n<h4>Un</h4>\n<p>Texte 1</p>"
  );
});

test("the letters typed in one text are undone together", () => {
  type(box("Énoncé"), "A");
  type(box("Énoncé"), "AB");
  fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
  expect(box("Énoncé").textContent).toBe("Énoncé");
  expect(screen.getByRole("button", { name: "Annuler" }).disabled).toBe(true);
});

test("a proposal replaces its paragraph, and can be undone", async () => {
  fireEvent.click(await screen.findByRole("button", { name: /Remarque suivante/ }));
  screen.getByRole("region", { name: "Remarque de Claude : Faux" });
  fireEvent.click(screen.getByRole("tab", { name: /Explication en détails/ }));
  screen.getByText("Ces remarques portent sur un texte supprimé ou réécrit :");
  fireEvent.click(screen.getAllByRole("button", { name: "Accepter" })[0]);
  expect((await lastSave()).explanation).toContain(
    "<h4>Un</h4>\n<p>Vrai 1</p>\n<p>Vrai 2</p>\n<h4>Deux</h4>"
  );
  await screen.findByText("✓ Proposition acceptée");
  expect(sent[0]).toEqual(["PATCH", "/__reviews/01-a/r1", { decision: "accepted" }]);
  fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
  expect(screen.getAllByRole("textbox", { name: "Paragraphe" })[1].textContent).toBe("Texte 1");
});

test("a proposal for a title may be written as a title", async () => {
  fireEvent.click(await screen.findByRole("tab", { name: /Explication en détails\s*3/ }));
  fireEvent.click(screen.getAllByRole("button", { name: "Accepter" })[1]);
  expect((await lastSave()).explanation).toContain("\n<h4>Trois</h4>\n<p>Texte 2</p>");
});

test("a paragraph can be removed after a quote that the page hides", () => {
  fireEvent.click(screen.getByRole("tab", { name: /Explication en détails/ }));
  const paragraphs = () => screen.getAllByRole("textbox", { name: "Paragraphe" });
  window.getSelection().selectAllChildren(paragraphs()[1]);
  window.getSelection().collapseToEnd();
  fireEvent.keyDown(paragraphs()[1], { key: "Enter" });
  expect(paragraphs()).toHaveLength(3);

  type(paragraphs()[1], "Message");
  fireEvent.focusIn(paragraphs()[1]);
  fireEvent.click(tool("Citation"));
  expect(paragraphs().map(({ textContent }) => textContent)).toEqual(["Début", ""]);

  fireEvent.keyDown(paragraphs()[1], { key: "Backspace" });
  expect(paragraphs()).toHaveLength(2);
});

test("an empty paragraph cannot be sent to Claude", () => {
  fireEvent.click(screen.getByRole("tab", { name: /Explication en détails/ }));
  const paragraph = screen.getAllByRole("textbox", { name: "Paragraphe" })[1];
  fireEvent.focusIn(paragraph);
  expect(tool("Faire vérifier")).not.toBeNull();
  type(paragraph, "");
  expect(tool("Faire vérifier")).toBeNull();
});

test("a text is sent to Claude with a question", async () => {
  fireEvent.click(screen.getByRole("button", { name: "Faire vérifier l'énoncé" }));
  fireEvent.change(screen.getByLabelText("Votre question (facultatif)", { exact: false }), {
    target: { value: "Est-ce clair ?" },
  });
  fireEvent.submit(document.querySelector("form"));
  await screen.findByText(/aucune session Claude Code/);
  expect(sent[0]).toEqual([
    "POST",
    "/__reviews/01-a",
    { target: "text", anchor: "", html: "Énoncé", comment: "Est-ce clair ?" },
  ]);
});

test("a review follows its paragraph while it is edited", async () => {
  fireEvent.click(await screen.findByRole("tab", { name: /Explication en détails\s*3/ }));
  type(screen.getAllByRole("textbox", { name: "Paragraphe" })[1], "Autre texte");
  expect(screen.getAllByRole("button", { name: "Accepter" })).toHaveLength(2);
  await waitFor(
    () => expect(sent).toEqual([["PATCH", "/__reviews/01-a/r1", { anchor: "Autre texte" }]]),
    { timeout: 2000 }
  );
});

test("the page can be seen again as before the answer", () => {
  fireEvent.click(screen.getByRole("button", { name: /^Après/ }));
  screen.getByText("Votre réponse, juste");
  fireEvent.click(screen.getByRole("button", { name: /^Avant/ }));
  expect(screen.queryByText("Votre réponse, juste")).toBeNull();
  expect(screen.getAllByRole("radio").some(({ checked }) => checked)).toBe(false);
  fireEvent.click(screen.getByLabelText("1920"));
  fireEvent.click(screen.getByRole("button", { name: "Valider" }));
  screen.getByText("Mauvaise réponse");
  const after = screen.getByRole("button", { name: /^Après/ });
  expect(after.getAttribute("aria-pressed")).toBe("true");
});
