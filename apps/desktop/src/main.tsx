import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { useEditorStore } from "./stores/editor-store";
import "./index.css";

const container = document.getElementById("root");
if (!container) throw new Error("root element not found");

if (import.meta.env.DEV) {
  (window as unknown as { __FRAMEOS_STORE__?: typeof useEditorStore }).__FRAMEOS_STORE__ =
    useEditorStore;
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
