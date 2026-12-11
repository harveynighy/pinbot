// SPDX-License-Identifier: AGPL-3.0-only
import { beforeEach, describe, expect, it } from "vitest";
import { cssSelector, findElement } from "./selector";

beforeEach(() => {
  document.body.replaceChildren();
  const main = document.createElement("main");
  main.id = "content";
  for (const text of ["one", "two", "three"]) {
    const p = document.createElement("p");
    p.textContent = text;
    main.append(p);
  }
  const odd = document.createElement("section");
  odd.id = "1 weird:id";
  odd.append(document.createElement("span"));
  document.body.append(main, odd, document.createElement("footer"));
});

describe("cssSelector", () => {
  it("anchors on the nearest unique id", () => {
    const second = document.querySelectorAll("p")[1]!;
    expect(cssSelector(second)).toBe("#content > p:nth-of-type(2)");
  });

  it("walks up to html when there is no id", () => {
    expect(cssSelector(document.querySelector("footer")!)).toBe("html > body > footer");
  });

  it("finds every element again, ids that need escaping included", () => {
    for (const el of document.body.querySelectorAll("*")) {
      expect(findElement(document, cssSelector(el))).toBe(el);
    }
  });

  it("skips ids that aren't unique", () => {
    document.querySelectorAll("p").forEach((p) => (p.id = "dup"));
    expect(cssSelector(document.querySelectorAll("p")[2]!)).toBe("#content > p:nth-of-type(3)");
  });
});

describe("findElement", () => {
  it("returns null for a bad selector instead of throwing", () => {
    expect(findElement(document, "p:::")).toBeNull();
  });
});
