// SPDX-License-Identifier: AGPL-3.0-only
import { render } from "preact";
import { Launcher } from "./Launcher";

const HOST_ID = "pinbot-widget";

/**
 * Mounts the widget in its own Shadow DOM so the host page's CSS can't
 * reach it and its CSS can't leak out. Calling it twice is a no-op.
 * Returns the shadow root.
 */
export function mount(doc: Document = document): ShadowRoot {
  const existing = doc.getElementById(HOST_ID);
  if (existing?.shadowRoot) return existing.shadowRoot;

  const host = doc.createElement("div");
  host.id = HOST_ID;
  doc.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  render(<Launcher />, root);
  return root;
}

if (typeof document !== "undefined" && document.currentScript) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mount(), { once: true });
  } else {
    mount();
  }
}
