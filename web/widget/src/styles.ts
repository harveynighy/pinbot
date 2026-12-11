// SPDX-License-Identifier: AGPL-3.0-only

// The default accent; each workspace can choose its own (KAN-67).
const ACCENT = "#c8410e";
const TOP = 2147483647;

export const styles = `
  :host { all: initial; }
  * { box-sizing: border-box; font: 400 14px/1.4 Inter, system-ui, sans-serif; }
  button { cursor: pointer; }
  button:focus-visible, textarea:focus-visible { outline: 2px solid #18181b; outline-offset: 2px; }

  .launcher {
    position: fixed; right: 24px; bottom: 24px; z-index: ${TOP};
    font-weight: 500; line-height: 1; color: #ffffff; background: ${ACCENT};
    border: 0; border-radius: 999px; padding: 12px 18px;
  }
  .hint, .toast {
    position: fixed; right: 24px; bottom: 72px; z-index: ${TOP}; margin: 0;
    max-width: 320px; padding: 8px 12px; color: #fafaf9; background: #18181b;
  }
  .toast { background: #991b1b; }

  .highlight {
    position: fixed; z-index: ${TOP - 2}; pointer-events: none;
    outline: 2px solid ${ACCENT}; outline-offset: 2px; background: rgb(200 65 14 / 0.08);
  }

  .pin { position: fixed; z-index: ${TOP - 1}; transform: translate(-50%, -50%); }
  .marker {
    width: 28px; height: 28px; border: 2px solid #ffffff; border-radius: 50% 50% 50% 0;
    color: #ffffff; background: ${ACCENT}; font-weight: 600; font-size: 12px;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
  }
  .card {
    position: absolute; top: 34px; left: 0; width: 260px; margin: 0; padding: 10px 12px;
    color: #18181b; background: #ffffff; border: 1px solid #d6d3d1;
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.12); white-space: pre-wrap; overflow-wrap: anywhere;
  }

  .composer {
    position: fixed; z-index: ${TOP}; width: 320px; padding: 12px;
    display: grid; gap: 8px; color: #18181b; background: #ffffff;
    border: 1px solid #d6d3d1; box-shadow: 0 8px 24px rgb(0 0 0 / 0.16);
  }
  .composer label { font-weight: 500; }
  .composer textarea { width: 100%; padding: 8px; border: 1px solid #a8a29e; resize: vertical; }
  .composer p { margin: 0; color: #991b1b; }
  .actions { display: flex; justify-content: flex-end; gap: 8px; }
  .actions button { padding: 8px 12px; border: 1px solid ${ACCENT}; color: #ffffff; background: ${ACCENT}; }
  .actions button.secondary { color: #18181b; background: #ffffff; border-color: #d6d3d1; }
  .actions button:disabled { opacity: 0.5; cursor: default; }
`;
