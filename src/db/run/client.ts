import type { Data } from "../types";
import type { Outcome } from "./engine";

const LIMIT_MS = 3000;
/** After this long the download of SQLite is reported as slow, but left to finish. */
const SLOW_MS = 30_000;
let idle: Worker | undefined;

const start = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

/** One query at a time. A query that runs too long takes its worker down with it. */
export function runInWorker(tables: Data[], sql: string, onSlow: () => void): Promise<Outcome> {
  const worker = idle ?? start();
  idle = undefined;
  return new Promise((resolve) => {
    let timer = window.setTimeout(onSlow, SLOW_MS);
    const finish = (outcome: Outcome, reuse: boolean) => {
      clearTimeout(timer);
      if (reuse && !idle) idle = worker;
      else worker.terminate();
      resolve(outcome);
    };
    worker.onmessage = (e: MessageEvent<Outcome | { ready: true }>) => {
      if ("ready" in e.data) {
        clearTimeout(timer);
        timer = window.setTimeout(
          () =>
            finish({ error: "Stopped after 3 seconds. Is something repeating forever?" }, false),
          LIMIT_MS,
        );
      } else finish(e.data, !("error" in e.data));
    };
    worker.onerror = () =>
      finish({ error: "SQLite could not be started. Check your connection and try again." }, false);
    worker.postMessage({ tables, sql });
  });
}
