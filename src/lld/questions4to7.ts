import { DIAGRAMS, py, wiki } from "./shared";
import type { LldQuestion } from "./types";

export const questions4to7: LldQuestion[] = [
  {
    chapter: 4,
    slug: "tic-tac-toe",
    title: "Design tic-tac-toe",
    difficulty: "Easy",
    prompt:
      "Two players take turns on an n by n board. Design the game so the board size can change.",
    requirements: [
      "Two players, X and O, alternate.",
      "A move on a taken square or out of turn is refused.",
      "Detect a win on a row, column or diagonal, and a draw.",
      "Out of scope to start: a computer opponent and undo.",
    ],
    classes: [
      { name: "Game", role: "Turns, the result and refusing bad moves." },
      { name: "Board", role: "Squares, and counting lines to spot a win." },
    ],
    diagram: `classDiagram
  direction LR
  class Game {
    +str turn
    +str winner
    +play(row, col) str
  }
  class Board {
    +int size
    +is_free(row, col) bool
    +place(row, col, mark) bool
  }
  Game *-- Board`,
    patterns: [
      {
        name: "KISS",
        why: "Two classes are enough. Piece and square classes would hold no behaviour.",
      },
      {
        name: "Cohesion",
        why: "The board owns the counts it needs to decide whether a move won.",
      },
    ],
    code: `class Board:
    def __init__(self, size=3):
        self.size = size
        self.cells = {}
        self.counts = {}  # (line, mark) -> marks on that line

    def is_free(self, row, col):
        inside = 0 <= row < self.size and 0 <= col < self.size
        return inside and (row, col) not in self.cells

    def place(self, row, col, mark):
        """Returns True if this move completes a line. Constant time."""
        self.cells[(row, col)] = mark
        lines = [("row", row), ("col", col)]
        if row == col:
            lines.append(("diagonal", 0))
        if row + col == self.size - 1:
            lines.append(("anti", 0))
        won = False
        for line in lines:
            key = (line, mark)
            self.counts[key] = self.counts.get(key, 0) + 1
            won = won or self.counts[key] == self.size
        return won

class Game:
    def __init__(self, size=3):
        self.board = Board(size)
        self.turn = "X"
        self.winner = None

    def play(self, row, col):
        if self.winner or not self.board.is_free(row, col):
            return "refused"
        if self.board.place(row, col, self.turn):
            self.winner = self.turn
            return f"{self.turn} wins"
        if len(self.board.cells) == self.board.size ** 2:
            self.winner = "nobody"
            return "draw"
        self.turn = "O" if self.turn == "X" else "X"
        return "next"

# Try it
game = Game()
assert [game.play(0, 0), game.play(0, 0)] == ["next", "refused"]
for move in [(1, 0), (0, 1), (1, 1)]:
    assert game.play(*move) == "next"
assert game.play(0, 2) == "X wins"
assert game.play(2, 2) == "refused"`,
    followUps: [
      {
        q: "Win with k in a row on a huge board.",
        a: "Counting whole lines no longer works. From the last move, walk both ways in each of the four directions and count matching marks.",
      },
      {
        q: "Add a computer player.",
        a: "Give players a `choose(board)` method. A human version reads input, a computer version searches. That is a strategy.",
      },
    ],
    sources: [wiki("Tic-tac-toe", "Tic-tac-toe"), DIAGRAMS],
  },
  {
    chapter: 4,
    slug: "snake-and-ladder",
    title: "Design snakes and ladders",
    difficulty: "Easy",
    prompt:
      "Players roll a die and move along 100 squares, climbing ladders and sliding down snakes. Design the classes.",
    requirements: [
      "Any number of players, in turn.",
      "A roll that would pass the last square is skipped.",
      "The first player to reach the last square wins.",
      "The game must be testable with chosen dice rolls.",
    ],
    classes: [
      { name: "Board", role: "Size and jumps." },
      { name: "Game", role: "Player positions and turn order." },
      { name: "Dice", role: "Anything with roll()." },
    ],
    diagram: `classDiagram
  direction LR
  class Game {
    +take_turn() str
  }
  class Board {
    +int size
    +land(square) int
  }
  class Dice {
    <<interface>>
    +roll() int
  }
  Game *-- Board
  Game --> Dice`,
    patterns: [
      {
        name: "One idea for two things",
        why: "A snake and a ladder are both a jump from one square to another, so one dictionary holds both.",
      },
      { name: "Dependency injection", why: "The dice is passed in, so a test chooses every roll." },
    ],
    code: `from collections import deque

class Board:
    def __init__(self, size, jumps):
        self.size = size
        self.jumps = jumps  # start -> end, for snakes and ladders alike

    def land(self, square):
        return self.jumps.get(square, square)

class Game:
    def __init__(self, board, players, dice):
        self.board = board
        self.dice = dice
        self.turns = deque(players)
        self.position = {p: 0 for p in players}
        self.winner = None

    def take_turn(self):
        if self.winner:
            return self.winner
        player = self.turns[0]
        self.turns.rotate(-1)
        target = self.position[player] + self.dice.roll()
        if target <= self.board.size:
            self.position[player] = self.board.land(target)
        if self.position[player] == self.board.size:
            self.winner = player
        return player

# Try it
class Loaded:
    def __init__(self, rolls):
        self.rolls = iter(rolls)

    def roll(self):
        return next(self.rolls)

game = Game(Board(10, {3: 8, 9: 2}), ["asha", "ben"], Loaded([3, 1, 1, 2, 2]))
game.take_turn()
assert game.position["asha"] == 8
game.take_turn()
game.take_turn()
assert game.position["asha"] == 2
game.take_turn()
game.take_turn()
assert game.position == {"asha": 4, "ben": 8}`,
    followUps: [
      {
        q: "A jump lands on the start of another jump.",
        a: "Decide the rule first. Either forbid it when building the board or follow jumps until none remains, and guard against a loop.",
      },
      {
        q: "Two dice, or an extra turn on a six.",
        a: "Two dice is another `Dice`. The extra turn is a game rule: do not rotate the queue after a six.",
      },
    ],
    sources: [wiki("Snakes_and_ladders", "Snakes and ladders"), py("collections"), DIAGRAMS],
  },
  {
    chapter: 5,
    slug: "pizza-ordering",
    title: "Design pizza ordering",
    difficulty: "Easy",
    prompt:
      "A shop sells pizzas with sizes, crusts and toppings. Some combinations are not allowed. Design how an order is built and priced.",
    requirements: [
      "Size is required; toppings are optional, at most five.",
      "A stuffed crust is only available on large.",
      "The price depends on size, crust and topping count.",
      "A finished pizza cannot change.",
    ],
    classes: [
      { name: "Pizza", role: "An immutable result." },
      { name: "PizzaBuilder", role: "Collects choices and enforces the rules." },
      { name: "PriceList", role: "Turns a pizza into a price." },
    ],
    diagram: `classDiagram
  direction LR
  class PizzaBuilder {
    +size(size) PizzaBuilder
    +stuffed() PizzaBuilder
    +add(topping) PizzaBuilder
    +build() Pizza
  }
  class Pizza {
    <<frozen>>
    +str size
    +bool stuffed
    +tuple toppings
  }
  class PriceList {
    +price(pizza) int
  }
  PizzaBuilder ..> Pizza : creates
  PriceList ..> Pizza`,
    patterns: [
      {
        name: "Builder",
        why: "Rules that involve two choices can only be checked once both are known.",
      },
      {
        name: "Single responsibility",
        why: "Prices change often and do not belong inside the pizza.",
      },
    ],
    code: `from dataclasses import dataclass

@dataclass(frozen=True)
class Pizza:
    size: str
    stuffed: bool
    toppings: tuple

class PizzaBuilder:
    def __init__(self):
        self._size = None
        self._stuffed = False
        self._toppings = []

    def size(self, size):
        self._size = size
        return self

    def stuffed(self):
        self._stuffed = True
        return self

    def add(self, topping):
        self._toppings.append(topping)
        return self

    def build(self):
        if self._size is None:
            raise ValueError("size is required")
        if self._stuffed and self._size != "large":
            raise ValueError("stuffed crust needs large")
        if len(self._toppings) > 5:
            raise ValueError("too many toppings")
        return Pizza(self._size, self._stuffed, tuple(self._toppings))

class PriceList:
    base = {"small": 200, "large": 350}

    def price(self, pizza):
        return self.base[pizza.size] + 50 * pizza.stuffed + 30 * len(pizza.toppings)

# Try it
pizza = PizzaBuilder().size("large").stuffed().add("olive").build()
assert PriceList().price(pizza) == 430
try:
    PizzaBuilder().size("small").stuffed().build()
    raise AssertionError("should have refused")
except ValueError:
    pass`,
    followUps: [
      {
        q: "Why not a constructor with keyword arguments?",
        a: "In Python that is often better: fewer lines and the same checks in `__post_init__`. A builder earns its place when choices arrive one at a time, as from a chat or a form wizard.",
      },
      {
        q: "Add combo offers.",
        a: "Offers look at the whole order, so give the order a list of discount rules and leave `Pizza` alone.",
      },
    ],
    sources: [wiki("Builder_pattern", "Builder pattern"), py("dataclasses"), DIAGRAMS],
  },
  {
    chapter: 5,
    slug: "connection-pool",
    title: "Design a connection pool",
    difficulty: "Medium",
    prompt:
      "Opening a database connection is slow. Design a pool that reuses a limited number of them.",
    requirements: [
      "At most N connections exist.",
      "Connections are created only when needed.",
      "A returned connection is reused.",
      "Safe to use from several threads, and never leaks on an error.",
    ],
    classes: [
      { name: "Pool", role: "Hands out and takes back connections, up to a limit." },
      { name: "factory", role: "A function that opens one connection." },
    ],
    diagram: `classDiagram
  direction LR
  class Pool {
    +int limit
    +acquire() Connection
    +release(connection)
    +connection() context
  }
  class Connection
  class Factory {
    <<function>>
  }
  Pool o-- "0..*" Connection : idle
  Pool --> Factory : opens with`,
    patterns: [
      {
        name: "Factory",
        why: "The pool does not know how a connection is opened, so tests pass a fake.",
      },
      {
        name: "Not a singleton",
        why: "Create one pool at start-up and pass it in. A second database then needs no redesign.",
      },
      { name: "Context manager", why: "The connection goes back even when the code raises." },
    ],
    code: `import threading
from contextlib import contextmanager

class Pool:
    def __init__(self, factory, limit):
        self.factory = factory
        self.limit = limit
        self.idle = []
        self.created = 0
        self.lock = threading.Lock()

    def acquire(self):
        with self.lock:
            if self.idle:
                return self.idle.pop()
            if self.created == self.limit:
                raise RuntimeError("pool is empty")
            self.created += 1
        try:
            return self.factory()  # slow, so outside the lock
        except Exception:
            with self.lock:
                self.created -= 1
            raise

    def release(self, connection):
        with self.lock:
            self.idle.append(connection)

    @contextmanager
    def connection(self):
        taken = self.acquire()
        try:
            yield taken
        finally:
            self.release(taken)

# Try it
pool = Pool(object, limit=1)
with pool.connection() as first:
    try:
        pool.acquire()
        raise AssertionError("limit ignored")
    except RuntimeError:
        pass
with pool.connection() as second:
    assert second is first
assert pool.created == 1`,
    followUps: [
      {
        q: "Callers should wait instead of failing.",
        a: "Use a `threading.Condition`, or a `queue.Queue` of connections, and wait with a timeout so a stuck pool is noticed.",
      },
      {
        q: "A connection has died while idle.",
        a: "Check it when handing it out, or drop it after it has been idle too long, and lower the created count so a new one can be opened.",
      },
    ],
    sources: [py("threading"), py("contextlib"), DIAGRAMS],
  },
  {
    chapter: 6,
    slug: "coffee-shop",
    title: "Design a coffee shop menu",
    difficulty: "Easy",
    prompt:
      "Drinks can have any number of extras, each with its own price. Design it so new drinks and extras are easy to add.",
    requirements: [
      "Several base drinks.",
      "Extras combine freely and can repeat.",
      "A drink can report its price and a description.",
      "Out of scope to start: sizes and discounts.",
    ],
    classes: [
      { name: "Drink", role: "Interface: cost and description." },
      { name: "Espresso, Tea", role: "Base drinks." },
      { name: "Extra", role: "Wraps a drink and adds to it." },
    ],
    diagram: `classDiagram
  direction TB
  class Drink {
    <<interface>>
    +cost() int
    +describe() str
  }
  class Espresso
  class Extra {
    +str name
    +int price
  }
  Drink <|.. Espresso
  Drink <|.. Extra
  Extra o-- Drink : wraps`,
    patterns: [
      { name: "Decorator", why: "Combinations are built at run time, with no class for each." },
      {
        name: "Data over classes",
        why: "Milk and syrup differ only in name and price, so one Extra class takes both as values.",
      },
    ],
    code: `class Espresso:
    def cost(self):
        return 90

    def describe(self):
        return "espresso"

class Extra:
    def __init__(self, drink, name, price):
        self.drink = drink
        self.name = name
        self.price = price

    def cost(self):
        return self.drink.cost() + self.price

    def describe(self):
        return f"{self.drink.describe()}, {self.name}"

# Try it
drink = Extra(Extra(Espresso(), "milk", 20), "milk", 20)
assert drink.cost() == 130
assert drink.describe() == "espresso, milk, milk"`,
    followUps: [
      {
        q: "Would a list of extras be simpler?",
        a: "Yes, when extras only add a price and a name. Say so. Decorators pay off when an extra changes how the price is worked out, such as a percentage on top.",
      },
      {
        q: "Sizes change every extra's price.",
        a: "Ask the base drink for its size and let each extra look its price up by size.",
      },
    ],
    sources: [wiki("Decorator_pattern", "Decorator pattern"), DIAGRAMS],
  },
  {
    chapter: 6,
    slug: "file-system",
    title: "Design an in-memory file system",
    difficulty: "Medium",
    prompt:
      "Folders hold files and other folders. Support creating them by path, listing and total size.",
    requirements: [
      "Paths look like /a/b/c.",
      "Creating a file creates missing folders.",
      "The size of a folder is the sum of what is inside.",
      "Out of scope to start: permissions and links.",
    ],
    classes: [
      { name: "File", role: "Content and its size." },
      { name: "Folder", role: "Named children and their total size." },
      { name: "FileSystem", role: "Turns paths into objects." },
    ],
    diagram: `classDiagram
  direction TB
  class Node {
    <<interface>>
    +size() int
  }
  class File {
    +str content
  }
  class Folder {
    +dict children
  }
  class FileSystem {
    +write(path, content)
    +ls(path) list
    +size(path) int
  }
  Node <|.. File
  Node <|.. Folder
  Folder o-- "0..*" Node
  FileSystem *-- Folder : root`,
    patterns: [
      { name: "Composite", why: "size() works the same on a file and on a folder of any depth." },
      { name: "Facade", why: "Callers deal in paths and never walk the tree themselves." },
    ],
    code: `class File:
    def __init__(self, content=""):
        self.content = content

    def size(self):
        return len(self.content)

class Folder:
    def __init__(self):
        self.children = {}

    def size(self):
        return sum(child.size() for child in self.children.values())

class FileSystem:
    def __init__(self):
        self.root = Folder()

    def _parts(self, path):
        return [p for p in path.split("/") if p]

    def _find(self, path):
        node = self.root
        for part in self._parts(path):
            node = node.children[part]
        return node

    def write(self, path, content):
        *folders, name = self._parts(path)
        node = self.root
        for part in folders:
            node = node.children.setdefault(part, Folder())
            if not isinstance(node, Folder):
                raise ValueError(f"{part} is a file")
        node.children[name] = File(content)

    def ls(self, path):
        return sorted(self._find(path).children)

    def size(self, path):
        return self._find(path).size()

# Try it
fs = FileSystem()
fs.write("/a/b/notes.txt", "hello")
fs.write("/a/todo.txt", "hi")
assert fs.ls("/a") == ["b", "todo.txt"]
assert fs.size("/") == 7 and fs.size("/a/b") == 5`,
    followUps: [
      {
        q: "size() is called constantly on huge trees.",
        a: "Store a running total in each folder and update the chain of parents on every write. Reads become constant and writes cost the depth.",
      },
      {
        q: "Add search by name or extension.",
        a: "Walk the tree with a test function passed in. New kinds of search are new functions, not new methods.",
      },
    ],
    sources: [wiki("Composite_pattern", "Composite pattern"), DIAGRAMS],
  },
  {
    chapter: 7,
    slug: "splitwise",
    title: "Design an expense splitter",
    difficulty: "Medium",
    prompt:
      "Friends share expenses, split equally or by exact amounts, and want to see who owes whom. Design the classes.",
    requirements: [
      "An expense has a payer, an amount and people who share it.",
      "Split equally or by exact amounts.",
      "Show each person's balance.",
      "Money must never be lost to rounding.",
    ],
    classes: [
      { name: "Ledger", role: "Records expenses and keeps balances." },
      { name: "Split", role: "A function that turns an amount into shares." },
    ],
    diagram: `classDiagram
  direction LR
  class Ledger {
    +add(payer, amount, split)
    +balance(person) int
    +settlements() list
  }
  class Split {
    <<interface>>
    +shares(amount) dict
  }
  class Equal
  class Exact
  Split <|.. Equal
  Split <|.. Exact
  Ledger ..> Split`,
    patterns: [
      {
        name: "Strategy",
        why: "Percentage or share based splits are new classes; the ledger is unchanged.",
      },
      {
        name: "Whole units",
        why: "Amounts are integers in the smallest coin, and leftovers are handed out one by one.",
      },
    ],
    code: `from collections import defaultdict

class Equal:
    def __init__(self, people):
        self.people = people

    def shares(self, amount):
        each, extra = divmod(amount, len(self.people))
        return {p: each + (i < extra) for i, p in enumerate(self.people)}

class Exact:
    def __init__(self, amounts):
        self.amounts = amounts

    def shares(self, amount):
        if sum(self.amounts.values()) != amount:
            raise ValueError("shares do not add up")
        return self.amounts

class Ledger:
    def __init__(self):
        self.balances = defaultdict(int)  # positive: is owed money

    def add(self, payer, amount, split):
        shares = split.shares(amount)  # may refuse, before anything changes
        self.balances[payer] += amount
        for person, share in shares.items():
            self.balances[person] -= share

    def settlements(self):
        """Who pays whom, matching debtors with creditors."""
        owed = [[p, b] for p, b in self.balances.items() if b > 0]
        owing = [[p, -b] for p, b in self.balances.items() if b < 0]
        out = []
        while owed and owing:
            amount = min(owed[-1][1], owing[-1][1])
            out.append((owing[-1][0], owed[-1][0], amount))
            for side in (owed, owing):
                side[-1][1] -= amount
                if side[-1][1] == 0:
                    side.pop()
        return out

# Try it
ledger = Ledger()
ledger.add("asha", 100, Equal(["asha", "ben", "cy"]))
assert dict(ledger.balances) == {"asha": 66, "ben": -33, "cy": -33}
ledger.add("ben", 33, Exact({"asha": 33}))
assert ledger.settlements() == [("cy", "asha", 33)]`,
    followUps: [
      {
        q: "Find the fewest payments.",
        a: "The matching above gives at most people minus one. The true minimum is a hard search problem (NP-hard), so apps use a greedy answer.",
      },
      {
        q: "An expense was entered wrongly.",
        a: "Do not edit balances. Keep the list of expenses, add a reversing entry and the new one, so history stays honest.",
      },
    ],
    sources: [wiki("Strategy_pattern", "Strategy pattern"), py("collections"), DIAGRAMS],
  },
  {
    chapter: 7,
    slug: "elevator-system",
    title: "Design an elevator system",
    difficulty: "Hard",
    prompt:
      "A building has several lifts. People call from floors and choose destinations. Design it.",
    requirements: [
      "A hall call has a floor; a car call has a destination.",
      "A lift keeps going one way while there are stops ahead.",
      "Which lift answers a call must be easy to change.",
      "Out of scope to start: doors, weight limits and fire mode.",
    ],
    classes: [
      { name: "Lift", role: "Position, direction and pending stops." },
      { name: "Dispatcher", role: "A strategy that picks a lift for a call." },
      { name: "Building", role: "Receives calls and moves time forward." },
    ],
    diagram: `classDiagram
  direction LR
  class Building {
    +call(floor) Lift
    +tick()
  }
  class Lift {
    +int floor
    +int direction
    +set stops
    +step()
  }
  class Dispatcher {
    <<interface>>
    +pick(lifts, floor) Lift
  }
  Building *-- "1..*" Lift
  Building --> Dispatcher`,
    patterns: [
      { name: "Strategy", why: "Nearest car, least loaded or zoned dispatch can be swapped." },
      {
        name: "State",
        why: "Idle, up and down behave differently. A direction value is enough at this size.",
      },
    ],
    code: `class Lift:
    def __init__(self, floor=0):
        self.floor = floor
        self.direction = 0  # -1 down, 0 idle, 1 up
        self.stops = set()

    def add_stop(self, floor):
        if floor != self.floor:
            self.stops.add(floor)

    def step(self):
        """Moves one floor, keeping its direction while stops remain ahead."""
        if not self.stops:
            self.direction = 0
            return
        ahead = any((s - self.floor) * self.direction > 0 for s in self.stops)
        if not ahead:
            self.direction = 1 if max(self.stops) > self.floor else -1
        self.floor += self.direction
        self.stops.discard(self.floor)
        if not self.stops:
            self.direction = 0

class Nearest:
    def pick(self, lifts, floor):
        return min(lifts, key=lambda lift: abs(lift.floor - floor))

class Building:
    def __init__(self, lifts, dispatcher):
        self.lifts = lifts
        self.dispatcher = dispatcher

    def call(self, floor):
        lift = self.dispatcher.pick(self.lifts, floor)
        lift.add_stop(floor)
        return lift

    def tick(self):
        for lift in self.lifts:
            lift.step()

# Try it
low, high = Lift(0), Lift(9)
building = Building([low, high], Nearest())
assert building.call(7) is high
building.tick()
building.tick()
assert high.floor == 7 and high.direction == 0
low.add_stop(3)
low.step()
low.add_stop(0)
low.step()
assert low.floor == 2`,
    followUps: [
      {
        q: "Nearest is a bad choice when the lift is moving away.",
        a: "Score each lift by the distance it must travel before reaching the floor, counting the turn at the end of its run.",
      },
      {
        q: "Calls arrive from many floors at once.",
        a: "Put calls on a queue read by one controller thread, so lift state is only changed in one place.",
      },
    ],
    sources: [wiki("Elevator_algorithm", "Elevator algorithm"), DIAGRAMS],
  },
];
