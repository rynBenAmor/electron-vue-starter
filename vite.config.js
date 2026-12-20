import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";

const PROD_CSP_META = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function injectProdCsp() {
  return {
    name: "inject-prod-csp",
    apply: "build",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content: PROD_CSP_META,
          },
          injectTo: "head-prepend",
        },
      ];
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [
    vue(),
    ...(command === "serve" && !process.env.VITEST ? [vueDevTools()] : []),
    injectProdCsp(),
  ],

  base: "./",

  build: {
    outDir: "dist-vue",
    emptyOutDir: true,
  },

  server: {
    port: 5123,
    strictPort: true,
  },

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: [
          "color-functions",
          "import",
          "global-builtin",
          "legacy-js-api",
          "if-function",
        ],
      },
    },
  },
}));
