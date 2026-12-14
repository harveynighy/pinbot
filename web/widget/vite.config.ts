import preact from "@preact/preset-vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [preact()],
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
