import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages builds set GITHUB_PAGES=true; Cloudflare uses the root path.
  base: process.env.GITHUB_PAGES === "true" ? "/infinity-game/" : "/",
  build: {
    target: "es2022",
    sourcemap: true
  }
});