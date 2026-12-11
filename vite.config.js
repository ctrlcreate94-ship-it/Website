import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const { PORT = "3001" } = loadEnv(mode, process.cwd(), "PORT");
  const apiOrigin = `http://127.0.0.1:${PORT}`;

  return {
    // Keep the existing local preview path; GitHub Pages uses the new main repo path.
    base: process.env.GITHUB_PAGES === "true" ? "/Website/" : "/ParivaarWebsite/",
    server: {
      proxy: {
        "/api": apiOrigin,
        "/media": apiOrigin,
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(root, "index.html"),
          portfolio: resolve(root, "portfolio.html"),
          reviews: resolve(root, "reviews.html"),
          packages: resolve(root, "packages.html"),
          contact: resolve(root, "contact.html"),
          prints: resolve(root, "prints.html"),
          catering: resolve(root, "catering.html"),
                events: resolve(root, "events.html"),
          diary: resolve(root, "the-dharma-diary.html"),
          admin: resolve(root, "admin.html"),
        },
      },
    },
  };
});
