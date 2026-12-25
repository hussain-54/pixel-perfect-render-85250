import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { suppressClientAbortPlugin } from "./src/vite/suppress-client-abort.ts";

export default defineConfig({
  server: {
    port: 3000,
    host: true,
    watch: {
      ignored: [
        "**/test-results/**",
        "**/test-results-stale-*/**",
        "**/playwright-report/**",
        "**/playwright-report-stale-*/**",
        "**/blob-report/**",
        "**/playwright/.auth/**",
        "**/docs/qa/**",
      ],
    },
  },
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"],
  },
  plugins: [
    tailwindcss(),
    suppressClientAbortPlugin(),
    tanstackStart({
      server: { entry: "server" },
    }),
    nitro(),
    viteReact(),
  ],
});
