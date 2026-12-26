import { DIAGRAMS, py, wiki } from "./shared";
import type { LldQuestion } from "./types";

export const questions8to10: LldQuestion[] = [
  {
    chapter: 8,
    slug: "atm",
    title: "Design a cash machine",
    difficulty: "Medium",
    prompt: "A customer inserts a card, enters a PIN and withdraws cash. Design the machine.",
    requirements: [
      "Actions are only allowed at the right stage.",
      "Three wrong PINs keep the card.",
      "Pay out in the notes the machine actually holds.",
      "The account is only charged if the cash can be given.",
    ],
    classes: [
      { name: "ATM", role: "Current state and the customer's session." },
      { name: "Bank", role: "Checks PINs and moves money." },
      { name: "CashDrawer", role: "Notes held and how to make an amount." },
    ],
    diagram: `classDiagram
  direction LR
  class ATM {
    +State state
    +insert(card)
    +enter_pin(pin)
    +withdraw(amount) dict
  }
  class Bank {
    <<interface>>
    +check(card, pin) bool
    +debit(card, amount) bool
  }
  class CashDrawer {
    +plan(amount) dict
    +dispense(plan)
  }
  ATM --> Bank
  ATM *-- CashDrawer`,
    patterns: [
      {
        name: "State",
        why: "Each action is valid in one stage. An enum with a check is used here; split into classes if each stage gains more behaviour.",
      },
      { name: "Dependency injection", why: "The bank is passed in, so tests use a fake one." },
      {
        name: "Plan, then commit",
        why: "Work out the notes before charging, so no one pays for cash that cannot be given.",
      },
    ],
    code: `from enum import Enum, auto

class State(Enum):
    IDLE = auto()
    CARD = auto()
    READY = auto()

class CashDrawer:
    def __init__(self, notes):
        self.notes = notes  # value -> count

    def plan(self, amount):
        """Largest notes first. None if the amount cannot be made this way."""
        use = {}
        for value in sorted(self.notes, reverse=True):
            count = min(amount // value, self.notes[value])
            if count:
                use[value] = count
                amount -= value * count
        return use if amount == 0 else None

    def dispense(self, plan):
        for value, count in plan.items():
            self.notes[value] -= count

class ATM:
    def __init__(self, bank, drawer):
        self.bank = bank
        self.drawer = drawer
        self._reset()

    def _reset(self):
        self.state, self.card, self.tries = State.IDLE, None, 0

    def _require(self, state):
        if self.state != state:
            raise RuntimeError(f"not allowed now: {self.state.name}")

    def insert(self, card):
        self._require(State.IDLE)
        self.state, self.card = State.CARD, card

    def enter_pin(self, pin):
        self._require(State.CARD)
        if self.bank.check(self.card, pin):
            self.state = State.READY
            return "ok"
        self.tries += 1
        if self.tries == 3:
            self._reset()
            return "card kept"
        return "wrong pin"

    def withdraw(self, amount):
        self._require(State.READY)
        plan = self.drawer.plan(amount)
        if plan is None or not self.bank.debit(self.card, amount):
            self._reset()
            return None
        self.drawer.dispense(plan)
        self._reset()
        return plan

# Try it
class FakeBank:
    balance = 1000

    def check(self, card, pin):
        return pin == "1234"

    def debit(self, card, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True

atm = ATM(FakeBank(), CashDrawer({500: 1, 100: 2}))
atm.insert("c1")
assert atm.enter_pin("0000") == "wrong pin"
assert atm.enter_pin("1234") == "ok"
assert atm.withdraw(600) == {500: 1, 100: 1}
atm.insert("c1")
atm.enter_pin("1234")
assert atm.withdraw(300) is None and atm.bank.balance == 400`,
    followUps: [
      {
        q: "The bank is charged but the notes jam.",
        a: "Record the attempt first. If dispensing fails, send a reversal to the bank, and keep retrying it from the record.",
      },
      {
        q: "Largest first fails although the amount is possible.",
        a: "With notes of 500 and 200, 600 fails greedily but three 200s work. Search over counts, or use dynamic programming.",
      },
    ],
    sources: [py("enum"), wiki("State_pattern", "State pattern"), DIAGRAMS],
  },
  {
    chapter: 8,
    slug: "text-editor",
    title: "Design a text editor with undo",
    difficulty: "Medium",
    prompt: "Support inserting and deleting text at any position, with undo and redo.",
    requirements: [
      "Insert and delete at a position.",
      "Undo and redo any number of steps.",
      "A new edit discards what could be redone.",
      "Out of scope to start: formatting and several users.",
    ],
    classes: [
      { name: "Document", role: "The text." },
      { name: "Insert, Delete", role: "Commands that can reverse themselves." },
      { name: "History", role: "The undo and redo stacks." },
    ],
    diagram: `classDiagram
  direction LR
  class History {
    +execute(command)
    +undo()
    +redo()
  }
  class Command {
    <<interface>>
    +run(document)
    +undo(document)
  }
  class Insert
  class Delete {
    +str removed
  }
  class Document {
    +str text
  }
  Command <|.. Insert
  Command <|.. Delete
  History o-- "0..*" Command
  History --> Document
  Command ..> Document`,
    patterns: [
      { name: "Command", why: "Each edit is an object, so it can be stored and reversed." },
      {
        name: "Remember, do not recompute",
        why: "Delete saves what it removed, which is the only way to put it back.",
      },
    ],
    code: `class Document:
    def __init__(self):
        self.text = ""

class Insert:
    def __init__(self, at, text):
        self.at, self.text = at, text

    def run(self, doc):
        doc.text = doc.text[:self.at] + self.text + doc.text[self.at:]

    def undo(self, doc):
        doc.text = doc.text[:self.at] + doc.text[self.at + len(self.text):]

class Delete:
    def __init__(self, at, length):
        self.at, self.length = at, length
        self.removed = ""

    def run(self, doc):
        self.removed = doc.text[self.at:self.at + self.length]
        doc.text = doc.text[:self.at] + doc.text[self.at + self.length:]

    def undo(self, doc):
        doc.text = doc.text[:self.at] + self.removed + doc.text[self.at:]

class History:
    def __init__(self, doc):
        self.doc = doc
        self.done, self.undone = [], []

    def execute(self, command):
        command.run(self.doc)
        self.done.append(command)
        self.undone.clear()

    def undo(self):
        if self.done:
            command = self.done.pop()
            command.undo(self.doc)
            self.undone.append(command)

    def redo(self):
        if self.undone:
            command = self.undone.pop()
            command.run(self.doc)
            self.done.append(command)

# Try it
history = History(Document())
history.execute(Insert(0, "hello world"))
history.execute(Delete(5, 6))
assert history.doc.text == "hello"
history.undo()
assert history.doc.text == "hello world"
history.redo()
assert history.doc.text == "hello"
history.undo()
history.undo()
assert history.doc.text == ""`,
    followUps: [
      {
        q: "Undo should remove a whole word, not one letter.",
        a: "Merge commands typed close together, or wrap several in one composite command that undoes them in reverse.",
      },
      {
        q: "The document is very large.",
        a: "Rebuilding a string on each edit costs its length. Use a gap buffer, rope or piece table behind the same Document methods.",
      },
    ],
    sources: [
      wiki("Command_pattern", "Command pattern"),
      wiki("Piece_table", "Piece table"),
      DIAGRAMS,
    ],
  },
  {
    chapter: 9,
    slug: "rate-limiter",
    title: "Design a rate limiter",
    difficulty: "Medium",
    prompt: "Limit each user to a burst of requests that refills over time. Design the class.",
    requirements: [
      "Each user has their own allowance.",
      "Up to N at once, refilling at a steady rate.",
      "Safe with many threads.",
      "Testable without waiting.",
    ],
    classes: [
      { name: "RateLimiter", role: "Decides whether a user's request passes." },
      { name: "Bucket", role: "Tokens left and when they were last counted." },
      { name: "clock", role: "A function returning the time." },
    ],
    diagram: `classDiagram
  direction LR
  class RateLimiter {
    +allow(user) bool
  }
  class Bucket {
    +float tokens
    +float at
  }
  class Clock {
    <<function>>
  }
  RateLimiter *-- "0..*" Bucket
  RateLimiter --> Clock`,
    patterns: [
      {
        name: "Token bucket",
        why: "Allows short bursts while holding the average rate, with two numbers per user.",
      },
      { name: "Injected clock", why: "A test moves time by changing a value." },
      { name: "One lock", why: "Refill and spend are a check then act, so they share a lock." },
    ],
    code: `import threading
import time
from dataclasses import dataclass

@dataclass
class Bucket:
    tokens: float
    at: float

class RateLimiter:
    def __init__(self, capacity, per_second, clock=time.monotonic):
        self.capacity = capacity
        self.per_second = per_second
        self.clock = clock
        self.buckets = {}
        self.lock = threading.Lock()

    def allow(self, user):
        with self.lock:
            now = self.clock()
            bucket = self.buckets.setdefault(user, Bucket(self.capacity, now))
            refill = (now - bucket.at) * self.per_second
            bucket.tokens = min(self.capacity, bucket.tokens + refill)
            bucket.at = now
            if bucket.tokens < 1:
                return False
            bucket.tokens -= 1
            return True

# Try it
now = [0.0]
limiter = RateLimiter(2, 1, clock=lambda: now[0])
assert [limiter.allow("a") for _ in range(3)] == [True, True, False]
assert limiter.allow("b")
now[0] = 1.0
assert limiter.allow("a") and not limiter.allow("a")`,
    followUps: [
      {
        q: "One lock for all users is a bottleneck.",
        a: "Give each bucket its own lock, or split users across several locks by hash. Creating a bucket still needs care.",
      },
      {
        q: "The service runs on ten servers.",
        a: "Keep the counts in a shared store and update them atomically there, or give each server a tenth and accept some unfairness.",
      },
    ],
    sources: [wiki("Token_bucket", "Token bucket"), py("threading"), DIAGRAMS],
  },
  {
    chapter: 9,
    slug: "movie-ticket-booking",
    title: "Design movie seat booking",
    difficulty: "Hard",
    prompt:
      "Customers pick seats for a show, hold them while paying, and then book. No seat may be sold twice.",
    requirements: [
      "Hold one or more seats for five minutes.",
      "All the chosen seats are held, or none.",
      "Paying turns a hold into a booking.",
      "An expired hold frees the seats.",
    ],
    classes: [
      { name: "Show", role: "Seat status for one screening, behind one lock." },
      { name: "Hold", role: "Who holds a seat and until when." },
    ],
    diagram: `classDiagram
  direction LR
  class Show {
    +hold(user, seats) bool
    +confirm(user) list
  }
  class Hold {
    +str user
    +float expires
  }
  Show *-- "0..*" Hold : seats held`,
    patterns: [
      { name: "Lock per show", why: "Buyers of different shows never wait for each other." },
      {
        name: "Expiry checked on read",
        why: "No timer thread is needed: an old hold simply counts as free.",
      },
    ],
    code: `import threading
import time
from dataclasses import dataclass

HOLD_SECONDS = 300

@dataclass
class Hold:
    user: str
    expires: float

class Show:
    def __init__(self, seats, clock=time.monotonic):
        self.seats = set(seats)
        self.holds = {}
        self.booked = {}
        self.clock = clock
        self.lock = threading.Lock()

    def _free(self, seat, user):
        held = self.holds.get(seat)
        mine_or_expired = held is None or held.user == user or held.expires <= self.clock()
        return seat in self.seats and seat not in self.booked and mine_or_expired

    def hold(self, user, seats):
        with self.lock:
            if not all(self._free(s, user) for s in seats):
                return False
            until = self.clock() + HOLD_SECONDS
            for s in seats:
                self.holds[s] = Hold(user, until)
            return True

    def confirm(self, user):
        """Books every seat the user still holds."""
        with self.lock:
            now = self.clock()
            mine = [s for s, h in self.holds.items() if h.user == user and h.expires > now]
            for s in mine:
                self.booked[s] = user
                del self.holds[s]
            return sorted(mine)

# Try it
now = [0.0]
show = Show(["A1", "A2"], clock=lambda: now[0])
assert show.hold("asha", ["A1"])
assert not show.hold("ben", ["A1", "A2"])
assert "A2" not in show.holds
now[0] = 301
assert show.hold("ben", ["A1", "A2"])
assert show.confirm("asha") == []
assert show.confirm("ben") == ["A1", "A2"]`,
    followUps: [
      {
        q: "Payment succeeds just after the hold expired.",
        a: "Check the hold again when confirming. If the seats are gone, refund. Extending the hold when payment starts makes this rare.",
      },
      {
        q: "Several servers sell the same show.",
        a: "A process lock no longer helps. Make seat rows unique in the database, or update only where the seat is still free.",
      },
    ],
    sources: [py("threading"), py("dataclasses"), DIAGRAMS],
  },
  {
    chapter: 10,
    slug: "lru-cache",
    title: "Design a cache that evicts the least recently used",
    difficulty: "Medium",
    prompt:
      "A cache holds a fixed number of entries, each with a lifetime. Design it so it can be tested.",
    requirements: [
      "get and put in constant time.",
      "When full, drop the entry unused the longest.",
      "Entries expire after a time to live.",
      "Tests must not sleep.",
    ],
    classes: [
      { name: "Cache", role: "Storage, order of use and expiry." },
      { name: "clock", role: "A function returning the time." },
    ],
    diagram: `classDiagram
  direction LR
  class Cache {
    +int capacity
    +get(key) value
    +put(key, value)
  }
  class OrderedDict
  class Clock {
    <<function>>
  }
  Cache *-- OrderedDict
  Cache --> Clock`,
    patterns: [
      { name: "Injected clock", why: "Expiry is tested by moving a number, not by waiting." },
      {
        name: "Use the library",
        why: "OrderedDict already moves and drops entries in constant time.",
      },
    ],
    code: `import time
from collections import OrderedDict

class Cache:
    def __init__(self, capacity, ttl, clock=time.monotonic):
        self.capacity = capacity
        self.ttl = ttl
        self.clock = clock
        self.data = OrderedDict()  # key -> (value, expires)

    def get(self, key):
        entry = self.data.get(key)
        if entry is None:
            return None
        value, expires = entry
        if expires <= self.clock():
            del self.data[key]
            return None
        self.data.move_to_end(key)
        return value

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        elif len(self.data) == self.capacity:
            self.data.popitem(last=False)
        self.data[key] = (value, self.clock() + self.ttl)

# Try it
now = [0]
cache = Cache(2, ttl=10, clock=lambda: now[0])
cache.put("a", 1)
cache.put("b", 2)
assert cache.get("a") == 1
cache.put("c", 3)
assert cache.get("b") is None
now[0] = 10
assert cache.get("a") is None`,
    followUps: [
      {
        q: "Implement it without OrderedDict.",
        a: "A dictionary from key to node in a doubly linked list. Moving a node to the front and removing the tail are both constant time.",
      },
      {
        q: "Support other eviction rules.",
        a: "Move the order tracking behind an interface with `used(key)` and `victim()`, and pass in the policy.",
      },
    ],
    sources: [
      py("collections"),
      wiki("Cache_replacement_policies", "Cache replacement policies"),
      DIAGRAMS,
    ],
  },
  {
    chapter: 10,
    slug: "job-scheduler",
    title: "Design a job scheduler",
    difficulty: "Medium",
    prompt: "Run functions at a given time, some of them repeatedly. Make it easy to test.",
    requirements: [
      "Schedule a job once or every N seconds.",
      "Jobs run in time order.",
      "One failing job does not stop the others.",
      "A test can run hours of schedule instantly.",
    ],
    classes: [
      { name: "Scheduler", role: "A queue ordered by time, and running what is due." },
      { name: "Job", role: "A function and how often it repeats." },
    ],
    diagram: `classDiagram
  direction LR
  class Scheduler {
    +add(job, at)
    +run_due(now) list
  }
  class Job {
    +str name
    +int every
    +run()
  }
  Scheduler o-- "0..*" Job`,
    patterns: [
      {
        name: "Time as an argument",
        why: "run_due(now) holds all the logic. The loop that sleeps is a few lines outside it.",
      },
      { name: "Command", why: "A job is an action stored to run later." },
    ],
    code: `import heapq
from itertools import count

class Job:
    def __init__(self, name, run, every=None):
        self.name = name
        self.run = run
        self.every = every

class Scheduler:
    def __init__(self):
        self.queue = []  # (time, sequence, job)
        self.sequence = count()  # ties run in the order added

    def add(self, job, at):
        heapq.heappush(self.queue, (at, next(self.sequence), job))

    def run_due(self, now):
        failed = []
        while self.queue and self.queue[0][0] <= now:
            at, _, job = heapq.heappop(self.queue)
            try:
                job.run()
            except Exception:
                failed.append(job.name)
            if job.every:
                self.add(job, at + job.every)
        return failed

# Try it
ran = []
scheduler = Scheduler()
scheduler.add(Job("tick", lambda: ran.append("tick"), every=10), at=0)
scheduler.add(Job("boom", lambda: 1 / 0), at=5)
assert scheduler.run_due(25) == ["boom"]
assert ran == ["tick", "tick", "tick"]
assert scheduler.queue[0][0] == 30`,
    followUps: [
      {
        q: "A job takes longer than its interval.",
        a: "Run jobs on a pool of workers and decide whether a second run may overlap the first. Usually it should be skipped.",
      },
      {
        q: "The process restarts.",
        a: "Store the schedule, and decide per job whether missed runs are caught up or skipped.",
      },
    ],
    sources: [py("heapq"), py("sched"), DIAGRAMS],
  },
];
