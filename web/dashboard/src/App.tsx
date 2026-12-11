// SPDX-License-Identifier: AGPL-3.0-only
import type { Health } from "@pinbot/shared-types";
import { useEffect, useState } from "react";

type Load = { state: "loading" } | { state: "ready"; health: Health } | { state: "error" };

export function App({ fetcher = fetch }: { fetcher?: typeof fetch }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetcher("/api/health")
      .then((r) => (r.ok ? (r.json() as Promise<Health>) : Promise.reject(new Error(r.statusText))))
      .then((health) => !cancelled && setLoad({ state: "ready", health }))
      .catch(() => !cancelled && setLoad({ state: "error" }));
    return () => {
      cancelled = true;
    };
  }, [fetcher]);

  return (
    <main>
      <h1>PinBot</h1>
      {load.state === "loading" && <p>Connecting to the server…</p>}
      {load.state === "error" && <p role="alert">Can't reach the PinBot server.</p>}
      {load.state === "ready" && (
        <footer>
          <span>Version {load.health.version}</span> ·{" "}
          {/* AGPL-3.0 section 13: people using PinBot can get its source. */}
          <a href={load.health.source_url}>Source code</a>
        </footer>
      )}
    </main>
  );
}
