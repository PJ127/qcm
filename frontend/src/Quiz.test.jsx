import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Quiz from "./Quiz";

const questions = ["Rougeole", "Tétanos"].map((title) => ({
  id: title,
  title,
  text: `Question ${title}`,
  image: "a.png",
  explanationImage: "b.png",
  credits: { "a.png": { source: "A" }, "b.png": { source: "B" } },
  choices: [{ text: "1920" }, { text: "1968", correct: true }],
  explanation: "<p>Explication</p>",
  takeaway: "Message",
}));

beforeEach(() => {
  window.scrollTo = vi.fn();
  render(<Quiz questions={questions} onImageClick={() => {}} />);
});
afterEach(cleanup);

const answer = (text) => {
  fireEvent.click(screen.getByLabelText(text));
  fireEvent.click(screen.getByRole("button", { name: "Valider" }));
};

test("a wrong answer is named, with the right one", () => {
  expect(screen.getByRole("button", { name: "Valider" }).disabled).toBe(true);
  answer("1920");
  expect(document.activeElement.textContent).toContain("Mauvaise réponse");
  screen.getByText("Il fallait répondre : 1968");
  screen.getByText("Votre réponse");
  screen.getByText("Bonne réponse");
  screen.getByText("Message");
});

test("a right answer is not corrected", () => {
  answer("1968");
  screen.getByText("Votre réponse, juste");
  expect(screen.queryByText(/Il fallait répondre/)).toBeNull();
});

test("an answered question keeps its answer, and the quiz ends with the score", () => {
  answer("1968");
  fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
  expect(document.activeElement.textContent).toBe("Question Tétanos");
  answer("1920");
  fireEvent.click(screen.getByRole("button", { name: /Rougeole/ }));
  screen.getByText("Votre réponse, juste");
  expect(screen.queryByRole("button", { name: "Valider" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
  screen.getByText("1 / 2");
});
