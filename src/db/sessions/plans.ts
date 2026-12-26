import type { Cell } from "../../engine/types";
import { pySession } from "./python";
import { table, view } from "./sql";

const NAMES = ["asha", "bilal", "chen", "dev"];
const USERS = table(
  "users",
  ["id", "name"],
  NAMES.map((n, i) => [i + 1, n]),
);

type Input = { owners: number[] };
const fields = [
  {
    key: "owners",
    label: "User id of each order",
    kind: "numbers" as const,
    maxLen: 6,
    min: 1,
    max: 5,
  },
];
const ordersOf = ({ owners }: Input) =>
  table(
    "orders",
    ["id", "user_id"],
    owners.map((o, i) => [101 + i, o]),
  );
const call = (fn: string) => (input: Input) =>
  `${fn}(${JSON.stringify(USERS.rows)}, ${JSON.stringify(ordersOf(input).rows)})`;

export const nestedLoop = pySession<Input>({
  id: "db-nested-loop",
  title: "Nested loop join",
  blurb: "For every row on one side, look through the other. Cheap when one side is tiny.",
  complexity: { time: "O(n·m)", space: "O(1)" },
  source: `def nested_loop(users, orders):
    out = []
    for user_id, name in users:
        for order_id, owner in orders:
            if owner == user_id:
                out.append([name, order_id])
    return out`,
  fields,
  defaultInput: { owners: [2, 1, 2, 5, 3] },
  call: call("nested_loop"),
  run(input, step) {
    const orders = ordersOf(input);
    const out: Cell[][] = [];
    let comparisons = 0;
    const show = (u: number[] = [], o: number[] = []) => ({
      tables: [
        view(USERS, { active: u }),
        view(orders, { active: o }),
        view(table("out", ["name", "order_id"], out)),
      ],
    });
    step("out = []", "Join users to their orders.", show(), { comparisons });
    USERS.rows.forEach(([id, name], i) => {
      step("for user_id", `Take ${name}.`, show([i]), { comparisons });
      orders.rows.forEach(([order, owner], j) => {
        comparisons++;
        step(
          "if owner",
          `Order ${order} belongs to ${owner}: ${owner === id ? "match." : "no."}`,
          show([i], [j]),
          { comparisons },
        );
        if (owner === id) {
          out.push([name, order]);
          step("out.append", "Keep the pair.", show([i], [j]), { comparisons });
        }
      });
    });
    step(
      "return out",
      `${comparisons} comparisons: users × orders. An index on user_id would avoid most.`,
      {
        tables: [view(table("Result", ["name", "order_id"], out))],
      },
      { comparisons },
    );
  },
});

export const hashJoin = pySession<Input>({
  id: "db-hash-join",
  title: "Hash join",
  blurb: "Build a lookup table from the smaller side, then pass over the other side once.",
  complexity: { time: "O(n + m)", space: "O(n)" },
  source: `def hash_join(users, orders):
    names = {}
    for user_id, name in users:
        names[user_id] = name
    out = []
    for order_id, owner in orders:
        if owner in names:
            out.append([names[owner], order_id])
    return out`,
  fields,
  defaultInput: { owners: [2, 1, 2, 5, 3] },
  call: call("hash_join"),
  run(input, step) {
    const orders = ordersOf(input);
    const names: Cell[][] = [];
    const out: Cell[][] = [];
    let probes = 0;
    const show = (u: number[] = [], h: number[] = [], o: number[] = []) => ({
      tables: [
        view(USERS, { active: u }),
        view(table("names (hash table)", ["key", "value"], names), { active: h }),
        view(orders, { active: o }),
        view(table("out", ["name", "order_id"], out)),
      ],
    });
    step("names = {}", "Build phase: read the users once.", show(), { probes });
    USERS.rows.forEach(([id, name], i) => {
      names.push([id, name]);
      step("names[user_id] = name", `Store ${name} under ${id}.`, show([i], [i]), { probes });
    });
    step("out = []", "Probe phase: read the orders once.", show(), { probes });
    orders.rows.forEach(([order, owner], j) => {
      probes++;
      const k = names.findIndex((n) => n[0] === owner);
      step(
        "if owner in names",
        `Look up ${owner} for order ${order}: ${k < 0 ? "not there." : "found."}`,
        show([], k < 0 ? [] : [k], [j]),
        { probes },
      );
      if (k >= 0) {
        out.push([names[k][1], order]);
        step("out.append", "Keep the pair.", show([], [k], [j]), { probes });
      }
    });
    step(
      "return out",
      `${probes} lookups instead of users × orders comparisons, paid for with memory.`,
      {
        tables: [view(table("Result", ["name", "order_id"], out))],
      },
      { probes },
    );
  },
});
