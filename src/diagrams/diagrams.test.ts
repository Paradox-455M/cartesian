import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diagramKey } from "./key";
import { diagramSources } from "./sources";

describe("saved diagrams", () => {
  it("has one drawing per diagram and theme, and no leftovers (run `npm run diagrams`)", () => {
    const files = readdirSync(new URL("./svg/", import.meta.url)).sort();
    const wanted = diagramSources.map((d) => `${diagramKey(d.source, d.dark)}.svg`);
    expect(files).toEqual([...new Set(wanted)].sort());
  });
});
