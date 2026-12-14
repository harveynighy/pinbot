import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { App } from "./App";

test("shows the PinBot heading", () => {
  expect(renderToString(<App />)).toContain("<h1>PinBot</h1>");
});
