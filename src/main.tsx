import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/base.css";
import { nightSky } from "./ui/nightSky";

const stopSky = nightSky();
if (import.meta.hot) import.meta.hot.dispose(stopSky);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
