import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const PREAMBLE_PATH = "/@react-preamble";

/**
 * Dev only. The CSP in netlify.toml also applies under `netlify dev`, and it blocks inline
 * scripts, including the one plugin-react puts in index.html ("can't detect preamble").
 * Serving the same code from a URL keeps the CSP as strict in dev as it is in production.
 */
const externalReactPreamble = (): Plugin => ({
  name: "external-react-preamble",
  apply: "serve",
  resolveId: (id) => (id === PREAMBLE_PATH ? id : undefined),
  load: (id) => (id === PREAMBLE_PATH ? react.preambleCode.replace("__BASE__", "/") : undefined),
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replace(
        /<script type="module">[^<]*\/@react-refresh[\s\S]*?<\/script>/,
        `<script type="module" src="${PREAMBLE_PATH}"></script>`,
      ),
  },
});

export default defineConfig({
  plugins: [react(), externalReactPreamble()],
  server: {
    proxy: {
      "/api": "http://localhost:8888",
    },
  },
});
