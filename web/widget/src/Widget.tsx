// SPDX-License-Identifier: AGPL-3.0-only
import type { Pin } from "@pinbot/shared-types";
import { useEffect, useState } from "preact/hooks";
import { type Api, currentPageUrl } from "./api";
import { cssSelector, findElement } from "./selector";
import { styles } from "./styles";

// Preact 11 doesn't add "px" to numbers in style objects.
const px = (n: number) => `${n}px`;

type Mode =
  | { kind: "idle" }
  | { kind: "picking" }
  | { kind: "composing"; selector: string; element: Element };

interface Props {
  api: Api;
  doc: Document;
  /** The widget's own host element: clicks on it are never picked. */
  host: Element;
}

export function Widget({ api, doc, host }: Props) {
  const pageUrl = currentPageUrl(doc.location);
  const [pins, setPins] = useState<Pin[]>([]);
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [hovered, setHovered] = useState<Element | null>(null);
  const [openPin, setOpenPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Bumped on scroll and resize so markers follow their elements.
  const [, setLayoutTick] = useState(0);

  const addPin = (pin: Pin) =>
    setPins((current) => (current.some((p) => p.id === pin.id) ? current : [...current, pin]));

  useEffect(() => {
    const load = () =>
      api.listPins(pageUrl).then(
        (loaded) => {
          setPins(loaded);
          setError(null);
        },
        (e: Error) => setError(e.message),
      );
    void load();
    return api.live(pageUrl, addPin, load);
  }, [api, pageUrl]);

  useEffect(() => {
    const relayout = () => setLayoutTick((t) => t + 1);
    const view = doc.defaultView;
    view?.addEventListener("resize", relayout);
    doc.addEventListener("scroll", relayout, { capture: true, passive: true });
    return () => {
      view?.removeEventListener("resize", relayout);
      doc.removeEventListener("scroll", relayout, { capture: true });
    };
  }, [doc]);

  useEffect(() => {
    if (mode.kind === "idle") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMode({ kind: "idle" });
    };
    doc.addEventListener("keydown", onKey, true);
    if (mode.kind !== "picking") return () => doc.removeEventListener("keydown", onKey, true);

    const pickable = (target: EventTarget | null): target is Element =>
      target instanceof Element && target !== host && !host.contains(target);
    const onMove = (e: MouseEvent) => setHovered(pickable(e.target) ? e.target : null);
    const onClick = (e: MouseEvent) => {
      if (!pickable(e.target)) return;
      // The click picks an element; it mustn't also follow a link or press a button.
      e.preventDefault();
      e.stopPropagation();
      setHovered(null);
      setMode({ kind: "composing", selector: cssSelector(e.target), element: e.target });
    };
    doc.addEventListener("mousemove", onMove, true);
    doc.addEventListener("click", onClick, true);
    return () => {
      doc.removeEventListener("keydown", onKey, true);
      doc.removeEventListener("mousemove", onMove, true);
      doc.removeEventListener("click", onClick, true);
      setHovered(null);
    };
  }, [mode, doc, host]);

  const highlighted = mode.kind === "composing" ? mode.element : hovered;
  const highlightRect = highlighted?.getBoundingClientRect();

  return (
    <>
      <style>{styles}</style>
      {highlightRect && (
        <div
          class="highlight"
          style={{
            top: px(highlightRect.top),
            left: px(highlightRect.left),
            width: px(highlightRect.width),
            height: px(highlightRect.height),
          }}
        />
      )}

      {pins.map((pin, i) => {
        const rect = findElement(doc, pin.selector)?.getBoundingClientRect();
        if (!rect) return null;
        const open = openPin === pin.id;
        return (
          <div key={pin.id} class="pin" style={{ top: px(rect.top), left: px(rect.left) }}>
            <button
              type="button"
              class="marker"
              aria-expanded={open}
              aria-label={`Pin ${i + 1}`}
              onClick={() => setOpenPin(open ? null : pin.id)}
            >
              {i + 1}
            </button>
            {open && (
              <p class="card" role="note">
                {pin.comment}
              </p>
            )}
          </div>
        );
      })}

      {mode.kind === "composing" && (
        <Composer
          anchor={mode.element.getBoundingClientRect()}
          onCancel={() => setMode({ kind: "idle" })}
          onSave={async (comment) => {
            const pin = await api.createPin({
              page_url: pageUrl,
              selector: mode.selector,
              comment,
            });
            addPin(pin);
            setMode({ kind: "idle" });
          }}
        />
      )}

      {error && (
        <p class="toast" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        class="launcher"
        aria-pressed={mode.kind !== "idle"}
        onClick={() => setMode(mode.kind === "idle" ? { kind: "picking" } : { kind: "idle" })}
      >
        {mode.kind === "idle" ? "+ Leave feedback" : "Cancel"}
      </button>
      {mode.kind === "picking" && (
        <p class="hint" role="status">
          Click the part of the page your feedback is about. Esc to cancel.
        </p>
      )}
    </>
  );
}

interface ComposerProps {
  anchor: DOMRect;
  onSave: (comment: string) => Promise<void>;
  onCancel: () => void;
}

function Composer({ anchor, onSave, onCancel }: ComposerProps) {
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const top = Math.min(anchor.bottom + 8, window.innerHeight - 200);
  const left = Math.max(8, Math.min(anchor.left, window.innerWidth - 328));

  return (
    <form
      class="composer"
      style={{ top: px(Math.max(8, top)), left: px(left) }}
      aria-label="New pin"
      onSubmit={(e) => {
        e.preventDefault();
        if (!comment.trim() || saving) return;
        setSaving(true);
        setError(null);
        onSave(comment).catch((err: Error) => {
          setError(err.message);
          setSaving(false);
        });
      }}
    >
      <label for="pinbot-comment">Comment</label>
      <textarea
        id="pinbot-comment"
        rows={3}
        maxLength={5000}
        value={comment}
        autoFocus
        onInput={(e) => setComment(e.currentTarget.value)}
      />
      {error && <p role="alert">{error}</p>}
      <div class="actions">
        <button type="button" class="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" disabled={saving || !comment.trim()}>
          {saving ? "Saving…" : "Save pin"}
        </button>
      </div>
    </form>
  );
}
