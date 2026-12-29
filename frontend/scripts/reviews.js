// The side of Claude in the reviews asked from the editor: see README.md.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createReviews, findAnswerProblem, TARGETS } from "../reviews.js";

const reviews = createReviews(fileURLToPath(new URL("../.reviews", import.meta.url)));
const readInput = () => JSON.parse(fs.readFileSync(0, "utf8"));

// Prints each review that waits for an answer, one line of JSON each, as they come.
function listen() {
  const printed = new Set();
  const look = () => {
    reviews.keepListening();
    for (const { answer: _answer, ...review } of reviews.listWaiting()) {
      if (printed.has(review.id)) continue;
      printed.add(review.id);
      const previous = review.replyTo && reviews.get(review.replyTo);
      console.log(JSON.stringify({ ...review, previous: previous || undefined }));
    }
  };
  const stop = () => {
    reviews.stopListening();
    process.exit();
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  look();
  setInterval(look, 1000);
}

// Adds a remark that nobody asked for: { question, target, anchor, answer }.
function add({ question, target, anchor = "", answer }) {
  if (!TARGETS.includes(target)) throw new Error(`target: one of ${TARGETS.join(", ")}`);
  const problem = findAnswerProblem(target, answer);
  if (problem) throw new Error(problem);
  const id = reviews.add({ question, target, anchor, html: "", comment: "" });
  reviews.answer(id, answer);
  return id;
}

const [command, id] = process.argv.slice(2);
try {
  if (command === "listen") listen();
  else if (command === "answer") reviews.answer(id, readInput());
  else if (command === "add") console.log(add(readInput()));
  else throw new Error("usage: reviews.js listen | answer <id> | add");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
