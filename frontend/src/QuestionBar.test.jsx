import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import QuestionBar from "./QuestionBar";

// jsdom does not open dialogs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};

afterEach(cleanup);

const questions = ["Rougeole", "Tétanos", "Grippe"].map((title) => ({
  id: title,
  title,
}));
const statuses = {
  Rougeole: "correct",
  Tétanos: "incorrect",
  Grippe: "not_answered",
};

const renderBar = (props) =>
  render(
    <QuestionBar
      questions={questions}
      currentIndex={1}
      getStatus={({ id }) => statuses[id]}
      onQuestionSelect={() => {}}
      {...props}
    />
  );

test("each title tells its result without relying on color", () => {
  renderBar();
  screen.getByRole("button", { name: "Bonne réponse : Rougeole" });
  screen.getByRole("button", { name: "Mauvaise réponse : Tétanos" });
  screen.getByRole("button", { name: "Grippe" });
});

test("the current question is marked, and a title opens its question", () => {
  const onQuestionSelect = vi.fn();
  const { container } = renderBar({ onQuestionSelect });
  const current = container.querySelectorAll("[aria-current]");
  expect([...current].map((title) => title.textContent)).toEqual([
    "✕ Mauvaise réponse : Tétanos",
  ]);

  fireEvent.click(screen.getByRole("button", { name: "Grippe" }));
  expect(onQuestionSelect).toHaveBeenCalledWith(2);
});

test("both contact forms open from the bar", () => {
  renderBar();
  fireEvent.click(screen.getByRole("button", { name: "Contact" }));
  screen.getByRole("heading", { name: "Contact" });
  fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

  fireEvent.click(
    screen.getByRole("button", { name: /^Contribuer/ })
  );
  screen.getByRole("heading", { name: "Contribuer" });
});

test("an incomplete message is not sent, and the first error gets the focus", () => {
  window.fetch = vi.fn();
  renderBar();
  fireEvent.click(screen.getByRole("button", { name: "Contact" }));
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));

  const email = screen.getByLabelText(/Courriel/);
  expect(document.activeElement).toBe(email);
  expect(email.getAttribute("aria-invalid")).toBe("true");
  screen.getByText("Le message est obligatoire");
  expect(window.fetch).not.toHaveBeenCalled();
});
