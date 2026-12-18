import { expect, test } from "vitest";
import { mount } from "./mount";

test("mounts the widget inside a shadow root", () => {
  const host = mount();
  const button = host.shadowRoot?.querySelector("button");
  expect(button?.textContent).toBe("Feedback");
});
