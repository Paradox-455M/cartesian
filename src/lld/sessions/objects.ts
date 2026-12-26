import { defineAlgorithm, type ArchInput } from "../../engine/types";
import { scene } from "./scene";

const parkingSource = `class Spot:
    def __init__(self, number):
        self.number = number
        self.car = None

class Ticket:
    def __init__(self, car, spot):
        self.car = car
        self.spot = spot

class ParkingLot:
    def __init__(self, size):
        self.spots = [Spot(i) for i in range(1, size + 1)]
        self.tickets = {}

    def park(self, car):
        if car in self.tickets:
            return "already parked"
        spot = self.free_spot()
        if spot is None:
            return "full"
        spot.car = car
        self.tickets[car] = Ticket(car, spot)
        return f"spot {spot.number}"

    def free_spot(self):
        for spot in self.spots:
            if spot.car is None:
                return spot
        return None

    def leave(self, car):
        ticket = self.tickets.pop(car, None)
        if ticket is None:
            return "not here"
        ticket.spot.car = None
        return "bye"`;

const parkingArch = (spots: number): ArchInput => ({
  nodes: [
    { id: "driver", label: "Driver", x: 12, y: 28, kind: "client" },
    { id: "lot", label: "ParkingLot", x: 48, y: 28 },
    ...Array.from({ length: spots }, (_, i) => ({
      id: `spot${i + 1}`,
      label: `Spot ${i + 1}`,
      x: 87,
      y: 8 + i * 19,
      kind: "store" as const,
    })),
    { id: "ticket", label: "Ticket", x: 48, y: 50 },
  ],
  links: [
    ["driver", "lot"],
    ...Array.from({ length: spots }, (_, i): [string, string] => ["lot", `spot${i + 1}`]),
    ["lot", "ticket"],
  ],
});

export const parking = defineAlgorithm<{ size: number; events: string }>({
  id: "lld-parking",
  title: "Objects working together: a parking lot",
  blurb:
    "The lot owns its spots and creates a ticket for each parked car. Each object looks after its own facts.",
  badges: ["composition"],
  source: parkingSource,
  fields: [
    { key: "size", label: "Spots", kind: "number", min: 1, max: 3 },
    {
      key: "events",
      label: "Cars",
      kind: "text",
      maxLen: 8,
      allowed: /^[A-Da-d]*$/,
      hint: "A–D parks a car, a–d drives it away",
    },
  ],
  defaultInput: { size: 2, events: "ABCaC" },
  arch: ({ size }) => parkingArch(size),
  trace({ size, events }) {
    const s = scene(parkingSource);
    const spots: (string | null)[] = Array(size).fill(null);
    const tickets = new Map<string, number>();
    const show = () => {
      spots.forEach((car, i) => (s.fields[`spot${i + 1}`] = car ? `car = ${car}` : "free"));
      if (tickets.size) {
        s.absent.delete("ticket");
        s.fields.ticket = [...tickets].map(([c, i]) => `${c}→${i + 1}`).join(" ");
      } else {
        s.absent.add("ticket");
        delete s.fields.ticket;
      }
    };
    show();
    s.step("self.spots = [Spot(i)", `The lot creates ${size} spot(s) and owns them.`, {
      on: ["lot"],
    });

    for (const e of events) {
      const car = e.toUpperCase();
      if (e === car) {
        const call = { call: ["driver", "lot"] as [string, string], vars: { car } };
        s.step("def park", `The driver asks the lot to park car ${car}.`, {
          ...call,
          on: ["lot"],
        });
        if (tickets.has(car)) {
          s.output.push(`${car}: already parked`);
          s.step('return "already parked"', `Car ${car} already holds a ticket.`, {
            on: ["ticket"],
            vars: { car },
          });
          continue;
        }
        s.step("spot = self.free_spot()", "Finding a space is the lot's job.", {
          on: ["lot"],
          vars: { car },
        });
        let free = -1;
        for (let i = 0; i < size && free < 0; i++) {
          const empty = spots[i] === null;
          s.step(
            "if spot.car is None",
            `Spot ${i + 1} is ${empty ? "free" : `taken by ${spots[i]}`}.`,
            { call: ["lot", `spot${i + 1}`], vars: { car } },
          );
          if (empty) free = i;
        }
        if (free < 0) {
          s.output.push(`${car}: full`);
          s.step('return "full"', "No spot is free, so nothing changes.", {
            call: ["lot", "driver"],
            vars: { car },
          });
          continue;
        }
        spots[free] = car;
        show();
        s.step("spot.car = car", `Spot ${free + 1} now holds car ${car}.`, {
          call: ["lot", `spot${free + 1}`],
          on: [`spot${free + 1}`],
          vars: { car },
        });
        tickets.set(car, free);
        show();
        s.step("Ticket(car, spot)", "A ticket is created to remember which spot the car has.", {
          call: ["lot", "ticket"],
          on: ["ticket"],
          vars: { car },
        });
        s.output.push(`${car}: spot ${free + 1}`);
        s.step('return f"spot', "The driver is told the spot number.", {
          call: ["lot", "driver"],
          vars: { car },
        });
      } else {
        s.step("def leave", `The driver of car ${car} wants to leave.`, {
          call: ["driver", "lot"],
          vars: { car },
        });
        const i = tickets.get(car);
        tickets.delete(car);
        s.step("self.tickets.pop", "The lot looks the ticket up and removes it.", {
          on: ["lot"],
          vars: { car },
        });
        if (i === undefined) {
          show();
          s.output.push(`${car}: not here`);
          s.step('return "not here"', `There is no ticket for car ${car}.`, {
            call: ["lot", "driver"],
            vars: { car },
          });
          continue;
        }
        spots[i] = null;
        show();
        s.step("ticket.spot.car = None", `Spot ${i + 1} is free again.`, {
          call: ["lot", `spot${i + 1}`],
          vars: { car },
        });
        s.output.push(`${car}: bye`);
        s.step('return "bye"', "Done.", { call: ["lot", "driver"], vars: { car } });
      }
    }
    return s.frames;
  },
});

const librarySource = `class Book:
    def __init__(self, title):
        self.title = title
        self.borrower = None

class Member:
    def __init__(self, name, limit):
        self.name = name
        self.limit = limit
        self.books = []

    def can_borrow(self):
        return len(self.books) < self.limit

class Library:
    def __init__(self, titles):
        self.books = {t: Book(t) for t in titles}

    def lend(self, title, member):
        book = self.books[title]
        if book.borrower is not None:
            return "taken"
        if not member.can_borrow():
            return "limit reached"
        book.borrower = member
        member.books.append(book)
        return "lent"

    def give_back(self, title):
        book = self.books[title]
        member = book.borrower
        if member is None:
            return "not lent"
        member.books.remove(book)
        book.borrower = None
        return "returned"`;

const TITLES = ["A", "B", "C"];
const MEMBERS = [
  { id: "asha", name: "Asha" },
  { id: "ben", name: "Ben" },
];

const libraryArch: ArchInput = {
  nodes: [
    { id: "asha", label: "Member Asha", x: 12, y: 10, kind: "client" },
    { id: "ben", label: "Member Ben", x: 12, y: 46, kind: "client" },
    { id: "library", label: "Library", x: 48, y: 28 },
    ...TITLES.map((t, i) => ({
      id: t,
      label: `Book ${t}`,
      x: 87,
      y: 8 + i * 19,
      kind: "store" as const,
    })),
  ],
  links: [
    ["asha", "library"],
    ["ben", "library"],
    ...TITLES.map((t): [string, string] => ["library", t]),
  ],
};

export const library = defineAlgorithm<{ limit: number; actions: string }>({
  id: "lld-library",
  title: "Two-way relationships: a library",
  blurb:
    "A book knows its borrower and a member knows their books. One method updates both, so they never disagree.",
  badges: ["association"],
  source: librarySource,
  fields: [
    { key: "limit", label: "Books per member", kind: "number", min: 1, max: 3 },
    {
      key: "actions",
      label: "Actions",
      kind: "text",
      maxLen: 8,
      allowed: /^[A-Ca-c1-3]*$/,
      hint: "A–C Asha borrows, a–c Ben borrows, 1–3 book A–C comes back",
    },
  ],
  defaultInput: { limit: 1, actions: "AaB1a" },
  arch: () => libraryArch,
  trace({ limit, actions }) {
    const s = scene(librarySource);
    const borrower: Record<string, string | null> = { A: null, B: null, C: null };
    const held: Record<string, string[]> = { asha: [], ben: [] };
    const nameOf = (id: string) => MEMBERS.find((m) => m.id === id)!.name;
    const show = () => {
      for (const t of TITLES)
        s.fields[t] = borrower[t] ? `with ${nameOf(borrower[t]!)}` : "on shelf";
      for (const m of MEMBERS)
        s.fields[m.id] = held[m.id].length ? `books: ${held[m.id].join(" ")}` : "no books";
    };
    show();
    s.step("self.books = {t: Book(t)", "The library creates and owns the books.", {
      on: ["library"],
    });

    for (const a of actions) {
      if (/[1-3]/.test(a)) {
        const title = TITLES[Number(a) - 1];
        const who = borrower[title];
        const vars = { title };
        s.step("def give_back", `Book ${title} is being returned.`, { on: ["library"], vars });
        if (!who) {
          s.output.push(`${title}: not lent`);
          s.step('return "not lent"', "Nobody has it, so there is nothing to undo.", {
            call: ["library", title],
            vars,
          });
          continue;
        }
        held[who] = held[who].filter((t) => t !== title);
        show();
        s.step("member.books.remove(book)", `${nameOf(who)} drops the book from their list.`, {
          call: ["library", who],
          vars,
        });
        borrower[title] = null;
        show();
        s.step("book.borrower = None", "The book forgets its borrower. Both sides now agree.", {
          call: ["library", title],
          vars,
        });
        s.output.push(`${title}: returned`);
        s.step('return "returned"', "Done.", { on: ["library"], vars });
        continue;
      }
      const title = a.toUpperCase();
      const who = a === title ? "asha" : "ben";
      const vars = { title, member: nameOf(who) };
      s.step("def lend", `${nameOf(who)} asks for book ${title}.`, {
        call: [who, "library"],
        vars,
      });
      if (borrower[title]) {
        s.output.push(`${title}: taken`);
        s.step('return "taken"', `${nameOf(borrower[title]!)} already has it.`, {
          call: ["library", title],
          vars,
        });
        continue;
      }
      const ok = held[who].length < limit;
      s.step(
        "return len(self.books) < self.limit",
        `The member knows their own limit: ${held[who].length} of ${limit} used.`,
        { call: ["library", who], vars },
      );
      if (!ok) {
        s.output.push(`${title}: limit reached`);
        s.step('return "limit reached"', "The loan is refused.", { on: [who], vars });
        continue;
      }
      borrower[title] = who;
      show();
      s.step("book.borrower = member", "First side of the link: the book points at the member.", {
        call: ["library", title],
        vars,
      });
      held[who].push(title);
      show();
      s.step("member.books.append(book)", "Second side: the member lists the book.", {
        call: ["library", who],
        vars,
      });
      s.output.push(`${title}: lent`);
      s.step('return "lent"', "Done.", { call: ["library", who], vars });
    }
    return s.frames;
  },
});
