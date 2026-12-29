import fs from "node:fs";
import path from "node:path";
import { createQuestionsEditor } from "./questionsEditor.js";
import { createReviews } from "./reviews.js";

const MODULE_ID = "virtual:questions";
const RESOLVED_ID = "\0" + MODULE_ID;

// The files of `public/` that a question shows.
export function imagesOf({ image, explanationImage, explanation }) {
  const inText = [...explanation.matchAll(/<img[^>]*src="([^"]+)"/g)];
  return [...new Set([image, explanationImage, ...inText.map((m) => m[1])])];
}

// `content/images.json` describes each image and says where it comes from. `cleared` is true once
// we know that we may reproduce it; until then, `todo` says what is left to do.
export function readImages(directory) {
  return JSON.parse(
    fs.readFileSync(path.join(directory, "..", "images.json"), "utf8")
  );
}

export function readQuestions(directory) {
  const images = readImages(directory);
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
      const explanation = read("explanation.html");
      const hasEssential = fs.existsSync(
        path.join(directory, id, "essential.html")
      );
      const credits = {};
      for (const image of imagesOf({ ...question, explanation })) {
        if (!images[image]) {
          throw new Error(`${id}: ${image} is missing from images.json`);
        }
        const { alt, source, url, license } = images[image];
        credits[image] = { alt, source, url, license };
      }
      return {
        id,
        ...question,
        explanation,
        essential: hasEssential ? read("essential.html") : null,
        takeaway: read("takeaway.html"),
        credits,
      };
    });
}

// Serves the questions of `directory` as a module. A production build only
// contains the questions marked `"reviewed": true`. It fails when there is none, or
// when one of them has no `essential.html` or shows an image that is not cleared.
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
        const incomplete = questions.filter(({ essential }) => !essential);
        if (incomplete.length > 0) {
          const ids = incomplete.map(({ id }) => id).join(", ");
          this.error(`Reviewed questions without essential.html: ${ids}`);
        }
        const images = readImages(directory);
        const blocked = questions
          .flatMap(imagesOf)
          .filter((image) => !images[image].cleared);
        if (blocked.length > 0) {
          this.error(`Images not cleared in images.json: ${blocked.join(", ")}`);
        }
      }
      return `export default ${JSON.stringify(questions)}`;
    },
    configureServer(server) {
      const content = path.dirname(directory);
      const editor = createQuestionsEditor(directory);
      const reviewsDirectory = path.join(content, "..", ".reviews");
      server.middlewares.use("/__editor", editor.handle);
      server.middlewares.use("/__reviews", createReviews(reviewsDirectory).handle);
      server.watcher.add([content, reviewsDirectory]);
      server.watcher.on("all", (event, file) => {
        if (file.startsWith(reviewsDirectory) && file.endsWith(".json")) {
          server.ws.send({ type: "custom", event: "reviews" });
        }
        if (!file.startsWith(content)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module) server.moduleGraph.invalidateModule(module);
        if (editor.hasWritten(file)) return;
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
