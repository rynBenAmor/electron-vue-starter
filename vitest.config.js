import { mergeConfig, defineConfig, configDefaults } from "vitest/config";
import viteConfig from "./vite.config.js";

// npm run test (or npm run test:unit -- --run)
export default defineConfig((env) =>
  mergeConfig(
    typeof viteConfig === "function" ? viteConfig(env) : viteConfig,
    defineConfig({
      base: "/",
      test: {
        environment: "jsdom",
        include: ["tests/**/*.{test,spec}.{js,ts}"],
        exclude: [...configDefaults.exclude, "e2e/**"],
      },
    })
  )
);
