import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves this repo from /student-schedule/ — base must match
  // the repo name so the live URL https://teteerhys1984-star.github.io/student-schedule/
  // resolves assets correctly. viteSingleFile inlines everything into one
  // HTML file, but keeping base correct protects future multi-asset builds.
  base: "/student-schedule/",
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: {
    // Allow the sandbox preview host(s) so the live preview can load the app.
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
