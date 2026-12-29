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

let saved;
beforeEach(async () => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  window.scrollTo = vi.fn();
  saved = [];
  vi.stubGlobal("fetch", async (url, options) => {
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
  fireEvent.click(screen.getByRole("button", { name: "Aperçu" }));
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
  fireEvent.click(screen.getByRole("tab", { name: "Explication en détails" }));
  const titles = () =>
    screen.getAllByRole("textbox", { name: "Titre de la section" }).map((title) => title.textContent);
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
