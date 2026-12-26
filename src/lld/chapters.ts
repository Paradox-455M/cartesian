import type { Chapter } from "../content/chapters";
import { OPEN } from "../tracks/counts";

/** Chapters 1..OPEN_CHAPTERS have lessons, sessions and questions; any later ones show as "soon". */
export const OPEN_CHAPTERS = OPEN.lld;

const soon = (
  n: number,
  title: string,
  short: string,
  summary: string,
  requires: number[],
): Chapter => ({ n, title, short, summary, algorithmIds: [], requires });

export const lldChapters: Chapter[] = [
  {
    n: 1,
    title: "The Interview, Objects and Relationships",
    short: "Objects",
    summary: "Turn a vague prompt into classes, and decide which object owns what.",
    algorithmIds: ["lld-parking", "lld-library"],
    requires: [],
  },
  {
    n: 2,
    title: "Single Responsibility and Open/Closed",
    short: "SRP and OCP",
    summary: "Give each class one reason to change, and add behaviour without editing old code.",
    algorithmIds: ["lld-checkout-before", "lld-checkout-after"],
    requires: [1],
  },
  {
    n: 3,
    title: "Liskov, Interface Segregation and Dependency Inversion",
    short: "LSP, ISP, DIP",
    summary: "Make subtypes safe to substitute, keep interfaces small and depend on abstractions.",
    algorithmIds: ["lld-refunds-before", "lld-refunds-after"],
    requires: [2],
  },
  soon(
    4,
    "Coupling, Cohesion and Simplicity",
    "Coupling",
    "Composition over inheritance, DRY, KISS and YAGNI.",
    [2],
  ),
  soon(5, "Creational Patterns", "Creational", "Factory, builder and singleton.", [3]),
  soon(6, "Structural Patterns", "Structural", "Adapter, decorator and facade.", [3, 4]),
  soon(7, "Strategy and Observer", "Strategy", "Swap an algorithm, or tell many listeners.", [3]),
  soon(8, "State and Command", "State", "Model a lifecycle, and make actions into objects.", [7]),
  soon(
    9,
    "Concurrency and Thread Safety",
    "Concurrency",
    "Locks, races and safe shared state.",
    [4],
  ),
  soon(10, "Testable Design", "Testing", "Seams, fakes and code you can check.", [3, 4]),
];
