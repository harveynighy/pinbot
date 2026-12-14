import { render } from "preact";
import { Widget } from "./Widget";

// Puts the widget in a Shadow DOM, so the website's styles can't change
// it and its styles can't leak into the website.
export function mount(target: HTMLElement = document.body): HTMLElement {
  const host = document.createElement("div");
  host.setAttribute("data-pinbot", "");
  const shadow = host.attachShadow({ mode: "open" });
  render(<Widget />, shadow);
  target.appendChild(host);
  return host;
}
