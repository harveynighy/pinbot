// SPDX-License-Identifier: AGPL-3.0-only
import { render } from "preact";
import { Api } from "./api";
import { Widget } from "./Widget";

const HOST_ID = "pinbot-widget";

export interface MountOptions {
  /** Where the PinBot server is, e.g. `https://pinbot.example.com`. */
  apiBase: string;
}

/**
 * Mounts the widget in its own Shadow DOM so the host page's CSS can't
 * reach it and its CSS can't leak out. Calling it twice is a no-op.
 * Returns the shadow root.
 */
export function mount(doc: Document = document, options?: MountOptions): ShadowRoot {
  const existing = doc.getElementById(HOST_ID);
  if (existing?.shadowRoot) return existing.shadowRoot;

  const host = doc.createElement("div");
  host.id = HOST_ID;
  doc.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  const api = new Api(options?.apiBase ?? doc.location.origin);
  render(<Widget api={api} doc={doc} host={host} />, root);
  return root;
}

// Loaded with <script src="https://your-pinbot/widget/widget.js">: talk to the
// server the script came from.
const script = typeof document !== "undefined" ? document.currentScript : null;
if (script instanceof HTMLScriptElement && script.src) {
  const options = { apiBase: new URL(script.src).origin };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mount(document, options), { once: true });
  } else {
    mount(document, options);
  }
}
