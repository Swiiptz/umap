import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/base.css";
import "./styles/atmosphere.css";
import { atmosphere } from "./ui/atmosphere";
import { nightSky } from "./ui/nightSky";

const stops = [nightSky(), atmosphere()];
if (import.meta.hot) import.meta.hot.dispose(() => stops.forEach((stop) => stop()));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
