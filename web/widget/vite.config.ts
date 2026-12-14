import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: {
    jsx: { runtime: "automatic", importSource: "preact" },
  },
  build: {
    lib: {
      entry: "src/main.tsx",
      name: "PinBot",
      formats: ["iife"],
      fileName: () => "pinbot-widget.js",
    },
  },
  test: {
    environment: "happy-dom",
  },
});
