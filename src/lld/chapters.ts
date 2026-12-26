import type { Chapter } from "../content/chapters";
import { OPEN } from "../tracks/counts";

/** Chapters 1..OPEN_CHAPTERS have lessons, sessions and questions; any later ones show as "soon". */
export const OPEN_CHAPTERS = OPEN.lld;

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
  {
    n: 4,
    title: "Coupling, Cohesion and Simplicity",
    short: "Coupling",
    summary: "Composition over inheritance, DRY, KISS and YAGNI.",
    algorithmIds: ["lld-report-before", "lld-report-after"],
    requires: [2],
  },
  {
    n: 5,
    title: "Creational Patterns",
    short: "Creational",
    summary: "Factory, builder and singleton.",
    algorithmIds: ["lld-factory", "lld-builder"],
    requires: [3],
  },
  {
    n: 6,
    title: "Structural Patterns",
    short: "Structural",
    summary: "Adapter, decorator, composite and facade.",
    algorithmIds: ["lld-decorator", "lld-adapter"],
    requires: [3, 4],
  },
  {
    n: 7,
    title: "Strategy and Observer",
    short: "Strategy",
    summary: "Swap an algorithm, or tell many listeners.",
    algorithmIds: ["lld-strategy", "lld-observer"],
    requires: [3],
  },
  {
    n: 8,
    title: "State and Command",
    short: "State",
    summary: "Model a lifecycle, and make actions into objects.",
    algorithmIds: ["lld-state", "lld-command"],
    requires: [7],
  },
  {
    n: 9,
    title: "Concurrency and Thread Safety",
    short: "Concurrency",
    summary: "Locks, races and safe shared state.",
    algorithmIds: ["lld-race", "lld-lock"],
    requires: [4],
  },
  {
    n: 10,
    title: "Testable Design",
    short: "Testing",
    summary: "Seams, fakes and code you can check.",
    algorithmIds: ["lld-signup-before", "lld-signup-after"],
    requires: [3, 4],
  },
];
