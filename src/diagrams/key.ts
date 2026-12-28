/** Names a drawing after what it was drawn from, so a changed diagram cannot show an old picture. */
export function diagramKey(source: string, dark: boolean) {
  // FNV-1a, run twice from different seeds: short, synchronous and the same in Node and browsers.
  const hash = (seed: number) => {
    let h = seed;
    for (const c of `${dark}\n${source}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
    return (h >>> 0).toString(16).padStart(8, "0");
  };
  return hash(0x811c9dc5) + hash(0x01000193);
}
