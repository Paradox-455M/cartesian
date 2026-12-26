import type { Data } from "../types";
import type { Outcome } from "./engine";

const LIMIT_MS = 3000;
/** For downloading SQLite, which a stalled connection would otherwise never end. */
const LOAD_MS = 30_000;
let idle: Worker | undefined;

const start = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

/** One query at a time. A query that runs too long takes its worker down with it. */
export function runInWorker(tables: Data[], sql: string): Promise<Outcome> {
  const worker = idle ?? start();
  idle = undefined;
  return new Promise((resolve) => {
    let timer: number | undefined = window.setTimeout(
      () => finish({ error: "SQLite is taking too long to load. Check your connection." }, false),
      LOAD_MS,
    );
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
