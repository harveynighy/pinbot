// SPDX-License-Identifier: AGPL-3.0-only
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

// Rules from the security baseline (KAN-65): no raw HTML injection anywhere.
const noRawHtml = {
  "no-restricted-properties": [
    "error",
    { property: "innerHTML", message: "Build DOM nodes instead (security baseline)." },
    { property: "outerHTML", message: "Build DOM nodes instead (security baseline)." },
  ],
  "no-restricted-syntax": [
    "error",
    {
      selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
      message: "Raw HTML is not allowed (security baseline).",
    },
    {
      selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
      message: "Build DOM nodes instead (security baseline).",
    },
    {
      selector: "CallExpression[callee.object.name='document'][callee.property.name='write']",
      message: "document.write is not allowed (security baseline).",
    },
  ],
  "no-eval": "error",
  "no-implied-eval": "error",
};

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "target/**",
      "web/shared-types/src/generated/**",
      "**/playwright-report/**",
      "**/test-results/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: noRawHtml,
  },
);
