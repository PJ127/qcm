import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jsonHandler } from "./questionsEditor.js";

// A review is about one text of a question. It is made of two files, so that the page
// and Claude never write in the same one:
// - `<id>.request.json`, by the page: the text to check, then what the author decided;
// - `<id>.answer.json`, by Claude.
export const TARGETS = ["text", "choices", "takeaway", "essential", "block"];
export const VERDICTS = ["Exact", "À corriger", "Trompeur", "Faux", "Non vérifié", "Proposition"];
export const DECISIONS = ["accepted", "refused", "read", "replied"];
const LISTENING_DELAY = 20_000;

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isAddress = (value) => isText(value) && /^https?:\/\/[^/]+\.[^/]+/.test(value);

// What is wrong with an answer to a review of `target`, or `null`.
export function findAnswerProblem(target, { verdict, message, sources, proposal }) {
  if (!VERDICTS.includes(verdict)) return `verdict: one of ${VERDICTS.join(", ")}`;
  if (!isText(message)) return "message: a text is expected";
  if (
    !Array.isArray(sources) ||
    !sources.every(({ label, href }) => isText(label) && isAddress(href))
  ) {
    return "sources: a list of { label, href } is expected";
  }
  if (proposal === undefined) return null;
  if (target === "choices") {
    const isValid =
      Array.isArray(proposal) &&
      proposal.every(({ text, correct }) => isText(text) && typeof correct === "boolean") &&
      proposal.filter(({ correct }) => correct).length === 1;
    return isValid ? null : "proposal: a list of { text, correct }, one correct";
  }
  return isText(proposal) ? null : "proposal: a text is expected";
}

export function createReviews(directory) {
  const fileOf = (id, part) => path.join(directory, `${id}.${part}.json`);
  const listeningFile = path.join(directory, "listening");

  const read = (id, part) =>
    fs.existsSync(fileOf(id, part)) ? JSON.parse(fs.readFileSync(fileOf(id, part), "utf8")) : null;

  // The other side never sees a file that is half written.
  const write = (id, part, value) => {
    fs.mkdirSync(directory, { recursive: true });
    const draft = path.join(directory, `${id}.${part}.draft`);
    fs.writeFileSync(draft, `${JSON.stringify(value, null, 2)}\n`);
    fs.renameSync(draft, fileOf(id, part));
  };

  const get = (id) => {
    const request = read(id, "request");
    return request && { id, ...request, answer: read(id, "answer") };
  };

  const list = () =>
    fs.existsSync(directory)
      ? fs
          .readdirSync(directory)
          .filter((name) => name.endsWith(".request.json"))
          .sort()
          .map((name) => get(name.replace(".request.json", "")))
      : [];

  // `anchor` is the plain text of a block, or how it begins: it finds the block again
  // when the page is reloaded.
  const add = ({ question, target, anchor, html, comment, replyTo }) => {
    const id = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
    write(id, "request", { question, target, anchor, html, comment, replyTo });
    return id;
  };

  const answer = (id, value) => {
    const request = read(id, "request");
    if (!request) throw new Error(`unknown review: ${id}`);
    const problem = findAnswerProblem(request.target, value);
    if (problem) throw new Error(problem);
    write(id, "answer", value);
  };

  const isListening = () =>
    fs.existsSync(listeningFile) &&
    Date.now() - fs.statSync(listeningFile).mtimeMs < LISTENING_DELAY;

  const handle = jsonHandler((method, [question, id], body) => {
    if (method === "GET") {
      const reviews = list().filter((review) => review.question === question);
      return [200, { reviews, isListening: isListening() }];
    }
    if (method === "POST") {
      const { target, anchor = "", html, comment = "", replyTo } = body;
      if (!TARGETS.includes(target) || typeof html !== "string") {
        return [400, { error: "invalid request" }];
      }
      return [200, { id: add({ question, target, anchor, html, comment, replyTo }) }];
    }
    if (method === "PATCH") {
      const review = list().find((item) => item.id === id);
      if (!review || review.question !== question) {
        return [404, { error: "unknown review" }];
      }
      const { decision = review.decision, anchor = review.anchor } = body;
      const isDecision = [undefined, null, ...DECISIONS].includes(decision);
      if (!isDecision || typeof anchor !== "string") {
        return [400, { error: "invalid change" }];
      }
      write(id, "request", { ...read(id, "request"), decision, anchor });
      return [200, {}];
    }
    return [405, { error: "GET, POST or PATCH" }];
  });

  return {
    add,
    answer,
    get,
    handle,
    list,
    listWaiting: () => list().filter((review) => !review.answer),
    keepListening: () => {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(listeningFile, "");
    },
    stopListening: () => fs.rmSync(listeningFile, { force: true }),
  };
}
