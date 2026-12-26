import initSqlJs from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import type { Data } from "../types";
import { runSql } from "./engine";

const loading = initSqlJs({ locateFile: () => wasmUrl });

self.onmessage = async (e: MessageEvent<{ tables: Data[]; sql: string }>) => {
  try {
    const SQL = await loading;
    // Tells the page that downloading is over, so its time limit covers only the query.
    self.postMessage({ ready: true });
    self.postMessage(runSql(SQL, e.data.tables, e.data.sql));
  } catch {
    self.postMessage({ error: "SQLite could not be loaded. Check your connection and try again." });
  }
};
