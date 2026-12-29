import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// The texts that are files of their own, with the name of each one in a question.
const HTML_FILES = {
  explanation: "explanation.html",
  essential: "essential.html",
  takeaway: "takeaway.html",
};
const FILES = ["question.json", ...Object.values(HTML_FILES)];

const readFile = (file) =>
  fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;

const versionOf = (directory) => {
  const contents = FILES.map((name) => readFile(path.join(directory, name)));
  return createHash("sha256").update(JSON.stringify(contents)).digest("hex");
};

export function readContent(directory) {
  const { text, choices } = JSON.parse(
    readFile(path.join(directory, "question.json"))
  );
  const content = { text, choices };
  for (const [field, name] of Object.entries(HTML_FILES)) {
    const html = readFile(path.join(directory, name)) ?? "";
    content[field] = html.replace(/\n$/, "");
  }
  return { ...content, version: versionOf(directory) };
}

function isValid({ text, choices, ...content }) {
  return (
    typeof text === "string" &&
    Object.keys(HTML_FILES).every((field) => typeof content[field] === "string") &&
    Array.isArray(choices) &&
    choices.every((choice) => typeof choice?.text === "string") &&
    choices.filter((choice) => choice.correct === true).length === 1
  );
}

// The files to write for this content, `null` for one to delete. Only those that
// change are listed. A question whose text changes has to be reviewed again.
export function changedFiles(directory, content) {
  const files = {};
  for (const [field, name] of Object.entries(HTML_FILES)) {
    const html = content[field] ? `${content[field]}\n` : null;
    // `essential.html` is missing until it is written; the other two always exist.
    files[name] = field === "essential" ? html : (html ?? "\n");
  }
  const question = JSON.parse(readFile(path.join(directory, "question.json")));
  const toJson = (reviewed) =>
    `${JSON.stringify(
      { ...question, reviewed, text: content.text, choices: content.choices },
      null,
      2
    )}\n`;
  files["question.json"] = toJson(question.reviewed);

  const keepChanged = () =>
    Object.fromEntries(
      Object.entries(files).filter(
        ([name, value]) => value !== readFile(path.join(directory, name))
      )
    );
  if (Object.keys(keepChanged()).length === 0) return {};
  files["question.json"] = toJson(false);
  return keepChanged();
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

// Lets the page read and save the texts of a question. Only the development server
// uses it: the published site has no such address.
export function createQuestionsEditor(directory) {
  const written = new Map();

  const save = (questionDirectory, { version, ...content }) => {
    if (!isValid(content)) return [400, { error: "invalid content" }];
    // Someone else wrote in these files since the page read them.
    if (version !== versionOf(questionDirectory)) {
      return [409, { error: "the files have changed" }];
    }
    const files = changedFiles(questionDirectory, content);
    for (const [name, value] of Object.entries(files)) {
      const file = path.join(questionDirectory, name);
      written.set(file, value);
      if (value === null) fs.rmSync(file);
      else fs.writeFileSync(file, value);
    }
    return [200, { version: versionOf(questionDirectory) }];
  };

  const answer = async (request) => {
    const id = decodeURIComponent(request.url.split("?")[0].slice(1));
    if (!fs.readdirSync(directory).includes(id)) {
      return [404, { error: "unknown question" }];
    }
    const questionDirectory = path.join(directory, id);
    if (request.method === "GET") return [200, readContent(questionDirectory)];
    if (request.method !== "PUT") return [405, { error: "GET or PUT" }];
    // A page of another site cannot send this type without asking first, which the
    // CORS rules of Vite refuse.
    if (request.headers["content-type"] !== "application/json") {
      return [415, { error: "JSON expected" }];
    }
    return save(questionDirectory, await readBody(request));
  };

  return {
    handle: async (request, response) => {
      let status, body;
      try {
        [status, body] = await answer(request);
      } catch (error) {
        [status, body] = [500, { error: error.message }];
      }
      response.statusCode = status;
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(body));
    },
    // True when `file` is as the page saved it, so that it needs no reload.
    hasWritten: (file) =>
      written.has(file) && written.get(file) === readFile(file),
  };
}
