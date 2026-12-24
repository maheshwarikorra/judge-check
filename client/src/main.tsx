import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import DemoApp from "./DemoApp";
import "./index.css";

const RootApp = import.meta.env.VITE_DEMO_MODE === "true" ? DemoApp : App;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootApp />
  </StrictMode>,
);
