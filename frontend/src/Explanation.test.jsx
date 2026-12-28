import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const setWidth = async (isWide) => {
  vi.resetModules();
  window.matchMedia = () => ({
    matches: isWide,
    addEventListener() {},
    removeEventListener() {},
  });
  return (await import("./Explanation")).default;
};

const question = {
  essential: "<p>Court</p>",
  explanation:
    '<p>Intro<a href="https://a.fr/">A</a></p><h4>Un</h4><p>b<img src="i.png"></p><h4>Deux</h4><p>c</p>',
  takeaway: "",
  credits: { "i.png": { source: "I" } },
};
const image = { src: "e.png", alt: "E", credit: { source: "E" } };

afterEach(cleanup);

test("a computer shows one tab at a time, and arrows change it", async () => {
  const Explanation = await setWidth(true);
  render(<Explanation question={question} image={image} />);
  screen.getByText("Court");
  expect(screen.queryByText("Intro")).toBeNull();

  fireEvent.keyDown(screen.getByRole("tab", { name: "L'essentiel" }), {
    key: "ArrowRight",
  });
  const details = screen.getByRole("tab", { name: "Explication en détails" });
  expect(document.activeElement).toBe(details);
  expect(screen.queryByText("Court")).toBeNull();
  const folds = [...document.querySelectorAll("details")];
  expect(folds.map((fold) => fold.open)).toEqual([true, false]);
});

test("a phone shows everything in a row", async () => {
  const Explanation = await setWidth(false);
  const onImageClick = vi.fn();
  render(
    <Explanation question={question} image={image} onImageClick={onImageClick} />
  );
  expect(screen.queryByRole("tab")).toBeNull();
  screen.getByText("Court");
  screen.getByText("Sources (1)");

  fireEvent.click(document.querySelector(".prose img"));
  expect(onImageClick).toHaveBeenCalledTimes(1);
  expect(onImageClick.mock.calls[0][0]).toMatchObject({
    src: "i.png",
    credit: { source: "I" },
  });
});

test("a thumbnail stays in place when the page is drawn again", async () => {
  const Explanation = await setWidth(false);
  const show = () => <Explanation question={question} image={image} />;
  const { rerender } = render(show());
  const thumbnail = document.querySelector(".prose img");
  rerender(show());
  // Otherwise the focus is lost when the enlarged image closes.
  expect(document.querySelector(".prose img")).toBe(thumbnail);
});

test("a missing essential text is announced", async () => {
  const Explanation = await setWidth(true);
  render(
    <Explanation question={{ ...question, essential: null }} image={image} />
  );
  screen.getByText(/Texte à écrire/);
});
