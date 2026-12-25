/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { algorithms } from "./registry";

/** The Python on screen is what people learn from, so it is run as well as displayed. Needs python3. */
describe("the displayed Python", () => {
  const results: Record<string, string | null> = JSON.parse(
    execFileSync("python3", [fileURLToPath(new URL("python_check.py", import.meta.url))], {
      input: JSON.stringify({
        algorithms: algorithms.map((a) => ({ id: a.id, source: a.source, input: a.defaultInput })),
      }),
      encoding: "utf8",
    }),
  );

  it.each(algorithms.map((a) => a.id))("%s: matches a brute-force reference", (id) => {
    expect(results[id], results[id] ?? "").toBeNull();
  });
});
