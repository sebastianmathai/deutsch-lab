import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { normalizePath } from "vite";
const project = normalizePath(fileURLToPath(new URL(".", import.meta.url)));
export default defineConfig({
  base: "/deutsch-lab/",
  publicDir: false,
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem,key,pdf}",
        "**/.git/**",
        "**/private-sources/**",
        "**/resources/**",
        "**/.venv/**",
        "**/learning-data/**",
        project + "tmp/**",
        "**/test-results/**",
      ],
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "storage", test: /node_modules[\\/](dexie|zod)/ }],
        },
      },
    },
  },
  plugins: [react(), tailwind()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/**/*.test.*"], environment: "jsdom" },
});
