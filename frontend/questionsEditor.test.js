// @vitest-environment node
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { changedFiles, createQuestionsEditor, readContent } from "./questionsEditor.js";

const ids = fs.readdirSync("content/questions");
let directory, server, editor, url;

beforeEach(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "questions-"));
  fs.cpSync("content/questions", directory, { recursive: true });
  editor = createQuestionsEditor(directory);
  server = http.createServer(editor.handle);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => {
  server.close();
  fs.rmSync(directory, { recursive: true });
});

const fileOf = (name) => path.join(directory, ids[0], name);
const read = (name) => fs.readFileSync(fileOf(name), "utf8");
const load = async () => (await fetch(`${url}/${ids[0]}`)).json();
const save = (content, type = "application/json", id = ids[0]) =>
  fetch(`${url}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": type },
    body: JSON.stringify(content),
  });

test.each(ids)("saving %s unchanged writes nothing", (id) => {
  const questionDirectory = path.join("content/questions", id);
  const content = readContent(questionDirectory);
  expect(changedFiles(questionDirectory, content)).toEqual({});
});

test("a change only touches its file, and the question has to be reviewed again", async () => {
  const question = JSON.parse(read("question.json"));
  fs.writeFileSync(
    fileOf("question.json"),
    `${JSON.stringify({ ...question, reviewed: true }, null, 2)}\n`
  );
  const explanation = read("explanation.html");
  const content = await load();
  const response = await save({ ...content, takeaway: "Nouveau" });
  expect(response.status).toBe(200);
  expect(read("takeaway.html")).toBe("Nouveau\n");
  expect(read("explanation.html")).toBe(explanation);
  expect(JSON.parse(read("question.json"))).toEqual({ ...question, reviewed: false });
  expect(editor.hasWritten(fileOf("takeaway.html"))).toBe(true);
  expect(editor.hasWritten(fileOf("explanation.html"))).toBe(false);

  const { version } = await response.json();
  expect((await save({ ...content, version })).status).toBe(200);
});

test("essential.html only exists once it is written", async () => {
  fs.rmSync(fileOf("essential.html"), { force: true });
  const content = await load();
  const { version } = await (await save({ ...content, essential: "<p>A</p>" })).json();
  expect(read("essential.html")).toBe("<p>A</p>\n");
  await save({ ...content, version });
  expect(fs.existsSync(fileOf("essential.html"))).toBe(false);
});

test("it does not overwrite what someone else wrote", async () => {
  const content = await load();
  fs.writeFileSync(fileOf("takeaway.html"), "Autre\n");
  expect((await save({ ...content, takeaway: "Nouveau" })).status).toBe(409);
  expect(read("takeaway.html")).toBe("Autre\n");
});

test("it refuses what it cannot save", async () => {
  const content = await load();
  const noGoodChoice = content.choices.map((choice) => ({ ...choice, correct: false }));
  expect((await save({ ...content, choices: noGoodChoice })).status).toBe(400);
  expect((await save(content, "text/plain")).status).toBe(415);
  expect((await save(content, "application/json", "..%2Fautre")).status).toBe(404);
});
