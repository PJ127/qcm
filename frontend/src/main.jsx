import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import questions from "virtual:questions";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App questions={questions} />
  </StrictMode>
);
