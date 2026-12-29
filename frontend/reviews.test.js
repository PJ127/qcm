// @vitest-environment node
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createReviews, findAnswerProblem } from "./reviews.js";

const answer = {
  verdict: "Faux",
  message: "Le nombre est faux.",
  sources: [{ label: "Revue, 2020", href: "https://example.org/a" }],
  proposal: "Texte",
};
let directory, server, reviews, url;

beforeEach(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "reviews-"));
  reviews = createReviews(path.join(directory, "reviews"));
  server = http.createServer(reviews.handle);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}/01-a`;
});
afterEach(() => {
  server.close();
  fs.rmSync(directory, { recursive: true });
});

const send = (method, body, id = "") =>
  fetch(`${url}${id && `/${id}`}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const load = async (address = url) => (await fetch(address)).json();

test("a review goes from the page to Claude, and back", async () => {
  expect(await load()).toEqual({ reviews: [], isListening: false });
  const request = { target: "block", anchor: "Un", html: "Un", comment: "Vrai ?" };
  const { id } = await (await send("POST", request)).json();
  expect(reviews.listWaiting()).toMatchObject([{ id, question: "01-a", ...request }]);

  reviews.answer(id, answer);
  expect(reviews.listWaiting()).toEqual([]);
  expect((await send("PATCH", { decision: "refused" }, id)).status).toBe(200);
  expect((await send("PATCH", { anchor: "Deux" }, id)).status).toBe(200);
  expect((await load()).reviews).toMatchObject([
    { id, answer, decision: "refused", anchor: "Deux" },
  ]);
  await send("PATCH", { decision: null }, id);
  expect((await load()).reviews[0].decision).toBeNull();
  expect((await load(url.replace("01-a", "02-b"))).reviews).toEqual([]);
});

test("the page knows whether Claude listens", async () => {
  reviews.keepListening();
  expect((await load()).isListening).toBe(true);
  reviews.stopListening();
  expect((await load()).isListening).toBe(false);
});

test("it refuses what is not a review", async () => {
  expect((await send("POST", { target: "autre", html: "" })).status).toBe(400);
  expect((await send("PATCH", { decision: "read" }, "..%2Fa")).status).toBe(404);
  expect(() => reviews.answer("a", answer)).toThrow("unknown review");
});

test("an answer is complete", () => {
  expect(findAnswerProblem("block", answer)).toBeNull();
  expect(findAnswerProblem("block", { ...answer, proposal: undefined })).toBeNull();
  expect(findAnswerProblem("block", { ...answer, verdict: "Bof" })).toMatch("verdict");
  expect(findAnswerProblem("block", { ...answer, message: "" })).toMatch("message");
  expect(findAnswerProblem("block", { ...answer, sources: [{ label: "A", href: "a" }] })).toMatch(
    "sources"
  );
  expect(findAnswerProblem("choices", answer)).toMatch("proposal");
  const choices = [
    { text: "A", correct: true },
    { text: "B", correct: false },
  ];
  expect(findAnswerProblem("choices", { ...answer, proposal: choices })).toBeNull();
});
