import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Site servi par GitHub Pages sous https://<compte>.github.io/umap/
export default defineConfig({
  base: "/umap/",
  plugins: [react()],
  server: { port: 5173 },
  // three.js et Firebase sont gros mais chargés à la demande (import dynamique).
  build: { chunkSizeWarningLimit: 1000 },
});
