import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // "server-only" lança erro fora do bundler do Next.
      "server-only": path("./tests/helpers/empty.ts"),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        // PGlite usa bastante memória; dois processos bastam.
        test: { name: "integration", include: ["tests/integration/**/*.test.ts"], maxWorkers: 2, hookTimeout: 60_000 },
      },
      {
        extends: true,
        test: {
          name: "cloud",
          include: ["tests/cloud/**/*.test.ts"],
          env: loadEnv("development", process.cwd(), ""),
          testTimeout: 20_000,
        },
      },
    ],
  },
});
