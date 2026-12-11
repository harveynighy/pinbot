// SPDX-License-Identifier: AGPL-3.0-only

/** `CSS.escape`, with a fallback for environments that lack it (jsdom). */
export function cssEscape(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(value);
  return value.replace(/^-?\d|[^\w-]/g, (c) => `\\${c.codePointAt(0)!.toString(16)} `);
}

/**
 * A CSS selector that finds `el` again on a later visit. Uses the nearest
 * ancestor with a unique id as an anchor, then `tag:nth-of-type()` steps.
 * Deliberately simple: making anchors survive page changes is later work.
 */
export function cssSelector(el: Element): string {
  const doc = el.ownerDocument;
  const steps: string[] = [];
  let node: Element | null = el;
  while (node && node !== doc.documentElement) {
    if (node.id) {
      const byId = `#${cssEscape(node.id)}`;
      if (doc.querySelectorAll(byId).length === 1) {
        steps.unshift(byId);
        return steps.join(" > ");
      }
    }
    const tag = node.localName;
    const parent: Element | null = node.parentElement;
    if (!parent) break;
    const sameTag = Array.from(parent.children).filter((c) => c.localName === tag);
    steps.unshift(sameTag.length === 1 ? tag : `${tag}:nth-of-type(${sameTag.indexOf(node) + 1})`);
    node = parent;
  }
  return steps.length ? `html > ${steps.join(" > ")}` : "html";
}

/** Finds the element a pin points at, or `null` if it's gone or the selector is bad. */
export function findElement(doc: Document, selector: string): Element | null {
  try {
    return doc.querySelector(selector);
  } catch {
    return null;
  }
}
