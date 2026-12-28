import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import questionsPlugin from "./questionsPlugin.js";

const questionsDirectory = fileURLToPath(
  new URL("./content/questions", import.meta.url)
);

export default defineConfig({
  plugins: [react(), questionsPlugin(questionsDirectory)],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  test: { environment: "jsdom" },
});
