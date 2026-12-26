export { recorder } from "../../engine/recorder";

/** 1234567 → "1.23M". */
export function compact(n: number) {
  for (const [size, unit] of [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "k"],
  ] as const) {
    if (n >= size) return `${+(n / size).toPrecision(3)}${unit}`;
  }
  return String(+n.toPrecision(3));
}

/** Decimal byte units, as used in back-of-the-envelope estimates. */
export function bytes(n: number) {
  for (const [size, unit] of [
    [1e15, "PB"],
    [1e12, "TB"],
    [1e9, "GB"],
    [1e6, "MB"],
    [1e3, "KB"],
  ] as const) {
    if (n >= size) return `${+(n / size).toPrecision(3)} ${unit}`;
  }
  return `${Math.round(n)} B`;
}
