// SPDX-License-Identifier: AGPL-3.0-only
import type { ApiError, LiveEvent, NewPin, Pin } from "@pinbot/shared-types";

/** The page address pins are stored under: the current address without its `#fragment`. */
export function currentPageUrl(loc: Location = location): string {
  return loc.href.split("#")[0]!;
}

export class Api {
  constructor(private readonly base: string) {}

  async listPins(pageUrl: string): Promise<Pin[]> {
    const res = await fetch(`${this.base}/api/pins?url=${encodeURIComponent(pageUrl)}`);
    if (!res.ok) throw new Error(await errorMessage(res));
    return (await res.json()) as Pin[];
  }

  async createPin(pin: NewPin): Promise<Pin> {
    const res = await fetch(`${this.base}/api/pins`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pin),
    });
    if (!res.ok) throw new Error(await errorMessage(res));
    return (await res.json()) as Pin;
  }

  /**
   * Calls `onPin` for each new pin on the page, reconnecting with a growing
   * delay if the connection drops. `onReconnect` runs after a reconnect, so
   * the caller can reload pins it may have missed. Returns a function that stops it.
   */
  live(pageUrl: string, onPin: (pin: Pin) => void, onReconnect: () => void): () => void {
    const url = new URL(`${this.base}/api/pins/live`, location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.searchParams.set("url", pageUrl);
    let socket: WebSocket | null = null;
    let stopped = false;
    let delay = 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const connect = (isRetry: boolean) => {
      socket = new WebSocket(url);
      socket.onopen = () => {
        delay = 1000;
        if (isRetry) onReconnect();
      };
      socket.onmessage = (e: MessageEvent<string>) => {
        const event = JSON.parse(e.data) as LiveEvent;
        if (event.type === "pin_created") onPin(event.pin);
      };
      socket.onclose = () => {
        if (stopped) return;
        timer = setTimeout(() => connect(true), delay);
        delay = Math.min(delay * 2, 30_000);
      };
    };
    connect(false);
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket?.close();
    };
  }
}

async function errorMessage(res: Response): Promise<string> {
  try {
    return ((await res.json()) as ApiError).message;
  } catch {
    return "Can't reach the PinBot server.";
  }
}
