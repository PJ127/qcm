import fs from "node:fs";
import path from "node:path";

const MODULE_ID = "virtual:questions";
const RESOLVED_ID = "\0" + MODULE_ID;

export function readQuestions(directory) {
  return fs
    .readdirSync(directory)
    .sort()
    .map((id) => {
      const read = (file) =>
        fs.readFileSync(path.join(directory, id, file), "utf8");
      const question = JSON.parse(read("question.json"));
      const correct = question.choices.filter((choice) => choice.correct);
      if (correct.length !== 1) {
        throw new Error(`${id}: expected exactly one correct choice`);
      }
      return {
        id,
        ...question,
        explanation: read("explanation.html"),
        takeaway: read("takeaway.html"),
      };
    });
}

// Serves the questions of `directory` as a module. A production build only
// contains the questions marked `"reviewed": true`, and fails when there is none.
export default function questionsPlugin(directory) {
  let isBuild = false;
  return {
    name: "questions",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      return id === MODULE_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      let questions = readQuestions(directory);
      if (isBuild) {
        questions = questions.filter((question) => question.reviewed === true);
        if (questions.length === 0) {
          this.error("No reviewed question to publish: see README.md");
        }
      }
      return `export default ${JSON.stringify(questions)}`;
    },
    configureServer(server) {
      server.watcher.add(directory);
      server.watcher.on("all", (event, file) => {
        if (!file.startsWith(directory)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
