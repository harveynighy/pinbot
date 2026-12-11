// SPDX-License-Identifier: AGPL-3.0-only
import type { Health } from "@pinbot/shared-types";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

// Lets React know it is running in a test, so act() works without warnings.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const health: Health = {
  status: "ok",
  version: "0.0.0",
  source_url: "https://github.com/harveynighy/pinbot",
};

async function renderApp(fetcher: typeof fetch) {
  const container = document.createElement("div");
  document.body.append(container);
  await act(async () => {
    createRoot(container).render(<App fetcher={fetcher} />);
  });
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("App", () => {
  it("shows the version and a source code link", async () => {
    const container = await renderApp(async () => Response.json(health));
    expect(container.textContent).toContain("Version 0.0.0");
    const link = container.querySelector("a");
    expect(link?.textContent).toBe("Source code");
    expect(link?.getAttribute("href")).toBe(health.source_url);
  });

  it("says when the server can't be reached", async () => {
    const container = await renderApp(async () => new Response(null, { status: 502 }));
    expect(container.querySelector("[role=alert]")?.textContent).toBe(
      "Can't reach the PinBot server.",
    );
  });
});
