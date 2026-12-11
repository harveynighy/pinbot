// SPDX-License-Identifier: AGPL-3.0-only
import { useState } from "preact/hooks";

// The default accent; each workspace can choose its own (KAN-67).
const ACCENT = "#c8410e";

const styles = `
  :host { all: initial; }
  button {
    position: fixed; right: 24px; bottom: 24px; z-index: 2147483647;
    font: 500 14px/1 system-ui, sans-serif; color: #ffffff; background: ${ACCENT};
    border: 0; border-radius: 999px; padding: 12px 18px; cursor: pointer;
  }
  button:focus-visible { outline: 2px solid #18181b; outline-offset: 2px; }
`;

export function Launcher() {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <style>{styles}</style>
      <button type="button" aria-pressed={picking} onClick={() => setPicking(!picking)}>
        {picking ? "Cancel" : "+ Leave feedback"}
      </button>
    </>
  );
}
