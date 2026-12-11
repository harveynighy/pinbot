// SPDX-License-Identifier: AGPL-3.0-only
import preact from "@preact/preset-vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [preact()],
  build: {
    lib: {
      entry: "src/index.tsx",
      name: "PinBot",
      formats: ["iife"],
      fileName: () => "widget.js",
    },
    target: "es2020",
  },
  test: {
    environment: "jsdom",
  },
});
