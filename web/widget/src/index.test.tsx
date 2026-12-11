// SPDX-License-Identifier: AGPL-3.0-only
import { describe, expect, it } from "vitest";
import { mount } from "./index";

describe("mount", () => {
  it("renders the launcher inside a shadow root", () => {
    const root = mount(document);
    const button = root.querySelector("button");
    expect(button?.textContent).toBe("+ Leave feedback");
    // The host page can't see the widget's elements.
    expect(document.querySelector("button")).toBeNull();
  });

  it("only mounts once", () => {
    const first = mount(document);
    const second = mount(document);
    expect(second).toBe(first);
    expect(document.querySelectorAll("#pinbot-widget")).toHaveLength(1);
  });
});
