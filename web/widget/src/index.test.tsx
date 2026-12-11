// SPDX-License-Identifier: AGPL-3.0-only
import type { Pin } from "@pinbot/shared-types";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "./index";

class FakeWebSocket {
  static last: FakeWebSocket | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  constructor(public url: URL) {
    FakeWebSocket.last = this;
  }
  close() {}
}

const savedPin: Pin = {
  id: "00000000-0000-0000-0000-000000000001",
  page_url: "http://localhost:3000/",
  selector: "#title",
  comment: "Make this bigger",
  created_at: "2026-12-11T12:00:00Z",
};

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  document.body.replaceChildren();
  const title = document.createElement("h1");
  title.id = "title";
  title.textContent = "Pricing";
  const link = document.createElement("a");
  link.href = "#elsewhere";
  link.textContent = "A link";
  document.body.append(title, link);

  fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(
      new Response(
        init?.method === "POST"
          ? JSON.stringify({ ...savedPin, id: "new", ...JSON.parse(init.body as string) })
          : JSON.stringify([savedPin]),
        { status: init?.method === "POST" ? 201 : 200 },
      ),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("WebSocket", FakeWebSocket);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("mount", () => {
  it("renders the launcher inside a shadow root", () => {
    const root = mount(document);
    const button = root.querySelector(".launcher");
    expect(button?.textContent).toBe("+ Leave feedback");
    // The host page can't see the widget's elements.
    expect(document.querySelector(".launcher")).toBeNull();
  });

  it("only mounts once", () => {
    const first = mount(document);
    const second = mount(document);
    expect(second).toBe(first);
    expect(document.querySelectorAll("#pinbot-widget")).toHaveLength(1);
  });
});

describe("the widget", () => {
  it("loads the page's pins and subscribes to new ones", async () => {
    const root = mount(document, { apiBase: "http://pinbot.test" });
    await vi.waitFor(() => expect(root.querySelectorAll(".marker")).toHaveLength(1));
    expect(fetchMock).toHaveBeenCalledWith(
      `http://pinbot.test/api/pins?url=${encodeURIComponent(location.href.split("#")[0]!)}`,
    );
    expect(FakeWebSocket.last?.url.toString()).toMatch(
      /^ws:\/\/pinbot\.test\/api\/pins\/live\?url=/,
    );

    FakeWebSocket.last!.onmessage!({
      data: JSON.stringify({ type: "pin_created", pin: { ...savedPin, id: "live" } }),
    });
    await tick();
    expect(root.querySelectorAll(".marker")).toHaveLength(2);
    // The same pin arriving twice (our own POST, then the live feed) shows once.
    FakeWebSocket.last!.onmessage!({
      data: JSON.stringify({ type: "pin_created", pin: { ...savedPin, id: "live" } }),
    });
    await tick();
    expect(root.querySelectorAll(".marker")).toHaveLength(2);
  });

  it("picks an element, saves a comment and shows the new pin", async () => {
    const root = mount(document, { apiBase: "http://pinbot.test" });
    await vi.waitFor(() => expect(root.querySelectorAll(".marker")).toHaveLength(1));
    // act() flushes Preact's effects, so the picking listeners are in place.
    act(() => (root.querySelector(".launcher") as HTMLButtonElement).click());

    const link = document.querySelector("a")!;
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => {
      link.dispatchEvent(click);
    });
    expect(click.defaultPrevented).toBe(true);

    const textarea = root.querySelector("textarea")!;
    textarea.value = "Wrong link";
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    await tick();
    (root.querySelector("form") as HTMLFormElement).requestSubmit();
    await vi.waitFor(() => expect(root.querySelector("form")).toBeNull());

    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === "POST")!;
    expect(JSON.parse(init.body)).toEqual({
      page_url: location.href.split("#")[0],
      selector: "html > body > a",
      comment: "Wrong link",
    });
    expect(root.querySelector("form")).toBeNull();
    expect(root.querySelectorAll(".marker")).toHaveLength(2);
    expect(root.querySelector(".launcher")?.textContent).toBe("+ Leave feedback");
  });

  it("shows the server's message when pins can't load", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: "internal", message: "Server trouble." }), {
        status: 500,
      }),
    );
    const root = mount(document, { apiBase: "http://pinbot.test" });
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe("Server trouble."),
    );
  });
});
