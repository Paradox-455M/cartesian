import { questions4to7 } from "./questions4to7";
import { questions8to10 } from "./questions8to10";
import type { LldQuestion } from "./types";

const DIAGRAMS = {
  title: "Mermaid: class diagrams",
  url: "https://mermaid.js.org/syntax/classDiagram.html",
};
const PY_ENUM = { title: "Python docs: enum", url: "https://docs.python.org/3/library/enum.html" };
const PY_ABC = { title: "Python docs: abc", url: "https://docs.python.org/3/library/abc.html" };
const PY_DATACLASS = {
  title: "Python docs: dataclasses",
  url: "https://docs.python.org/3/library/dataclasses.html",
};

const questions1to3: LldQuestion[] = [
  {
    chapter: 1,
    slug: "parking-lot",
    title: "Design a parking lot",
    difficulty: "Medium",
    prompt:
      "A car park has several floors with spots of different sizes. Vehicles enter, get a ticket, and pay when they leave. Design the classes.",
    requirements: [
      "Motorcycles, cars and trucks, each fitting spots of their size or larger.",
      "A vehicle gets the smallest free spot that fits.",
      "The fee depends on the hours parked and the vehicle size.",
      "Out of scope to start: reservations, payment providers, multiple entrances.",
    ],
    classes: [
      { name: "ParkingLot", role: "Parks and releases vehicles; the only entry point." },
      { name: "Spot", role: "Knows its size and whether it is taken." },
      { name: "Vehicle", role: "Plate and size." },
      { name: "Ticket", role: "Links a vehicle, a spot and the arrival time." },
      { name: "FeePolicy", role: "Turns a ticket and a leaving time into a price." },
    ],
    diagram: `classDiagram
  direction LR
  class ParkingLot {
    +park(vehicle, hour) Ticket
    +leave(plate, hour) int
  }
  class Spot {
    +Size size
    +fits(vehicle) bool
  }
  class Vehicle {
    +str plate
    +Size size
  }
  class Ticket {
    +int arrived
  }
  class FeePolicy {
    +fee(ticket, hour) int
  }
  ParkingLot *-- "1..*" Spot : owns
  ParkingLot o-- "0..*" Ticket : open
  ParkingLot --> FeePolicy : asks
  Ticket --> Vehicle
  Ticket --> Spot`,
    patterns: [
      { name: "Composition", why: "Spots exist only inside their lot." },
      {
        name: "Strategy for fees",
        why: "Pricing changes more often than parking, and weekends or members can be new policies.",
      },
    ],
    code: `from dataclasses import dataclass
from enum import IntEnum

class Size(IntEnum):
    MOTORCYCLE = 1
    CAR = 2
    TRUCK = 3

@dataclass
class Vehicle:
    plate: str
    size: Size

class Spot:
    def __init__(self, size):
        self.size = size
        self.vehicle = None

    def fits(self, vehicle):
        return self.vehicle is None and vehicle.size <= self.size

@dataclass
class Ticket:
    vehicle: Vehicle
    spot: Spot
    arrived: int

class HourlyFee:
    def fee(self, ticket, hour):
        return max(1, hour - ticket.arrived) * 10 * ticket.vehicle.size

class ParkingLot:
    def __init__(self, spots, fees):
        self.spots = spots
        self.fees = fees
        self.tickets = {}

    def park(self, vehicle, hour):
        if vehicle.plate in self.tickets:
            raise ValueError("already parked")
        free = [s for s in self.spots if s.fits(vehicle)]
        if not free:
            return None
        spot = min(free, key=lambda s: s.size)
        spot.vehicle = vehicle
        ticket = Ticket(vehicle, spot, hour)
        self.tickets[vehicle.plate] = ticket
        return ticket

    def leave(self, plate, hour):
        ticket = self.tickets.pop(plate)
        ticket.spot.vehicle = None
        return self.fees.fee(ticket, hour)

# Try it
lot = ParkingLot([Spot(Size.TRUCK), Spot(Size.CAR)], HourlyFee())
assert lot.park(Vehicle("A", Size.CAR), 9).spot.size == Size.CAR
assert lot.park(Vehicle("B", Size.CAR), 9).spot.size == Size.TRUCK
assert lot.park(Vehicle("C", Size.MOTORCYCLE), 9) is None
assert lot.leave("A", 12) == 60`,
    followUps: [
      {
        q: "Two entrances assign the same spot. What do you do?",
        a: "Choosing a spot and marking it taken must be one step. Hold a lock around both, or make the database update conditional on the spot still being free.",
      },
      {
        q: "The lot has 10,000 spots. Is scanning them fine?",
        a: "Keep a set of free spots per size. Taking one is then constant time, at the price of keeping the sets in step.",
      },
    ],
    sources: [PY_ENUM, PY_DATACLASS, DIAGRAMS],
  },
  {
    chapter: 1,
    slug: "library-management",
    title: "Design a library system",
    difficulty: "Medium",
    prompt:
      "A library lends copies of books to members for two weeks and fines late returns. Design the classes.",
    requirements: [
      "A title can have several copies, and each copy is lent separately.",
      "A member holds at most three copies.",
      "Returning late costs a fine per day.",
      "Out of scope to start: reservations and notifications.",
    ],
    classes: [
      { name: "Book", role: "The title: ISBN and name." },
      { name: "Copy", role: "One physical item of a book." },
      { name: "Member", role: "Knows their open loans and limit." },
      { name: "Loan", role: "One copy to one member, with its due day." },
      { name: "Library", role: "Creates and closes loans." },
    ],
    diagram: `classDiagram
  direction LR
  class Library {
    +lend(copy_id, member, day) Loan
    +give_back(copy_id, day) int
  }
  class Book {
    +str isbn
    +str name
  }
  class Copy {
    +str copy_id
  }
  class Member {
    +can_borrow() bool
  }
  class Loan {
    +int due
    +fine(day) int
  }
  Book "1" <-- "1..*" Copy : copy of
  Library *-- "0..*" Copy
  Library o-- "0..*" Loan : open
  Loan --> "1" Copy
  Loan --> "1" Member
  Member o-- "0..3" Loan`,
    patterns: [
      {
        name: "A class for the relationship",
        why: "The due day and fine belong to neither the copy nor the member.",
      },
      {
        name: "Title and copy kept apart",
        why: "Five copies share one name and ISBN, but are lent one by one.",
      },
    ],
    code: `from dataclasses import dataclass, field

LOAN_DAYS = 14
FINE_PER_DAY = 5

@dataclass
class Book:
    isbn: str
    name: str

@dataclass
class Copy:
    copy_id: str
    book: Book

@dataclass(eq=False)
class Member:
    name: str
    limit: int = 3
    loans: list = field(default_factory=list)

    def can_borrow(self):
        return len(self.loans) < self.limit

@dataclass(eq=False)
class Loan:
    copy: Copy
    member: Member
    due: int

    def fine(self, day):
        return max(0, day - self.due) * FINE_PER_DAY

class Library:
    def __init__(self, copies):
        self.copies = {c.copy_id: c for c in copies}
        self.loans = {}

    def lend(self, copy_id, member, day):
        if copy_id in self.loans or not member.can_borrow():
            return None
        loan = Loan(self.copies[copy_id], member, day + LOAN_DAYS)
        self.loans[copy_id] = loan
        member.loans.append(loan)
        return loan

    def give_back(self, copy_id, day):
        loan = self.loans.pop(copy_id)
        loan.member.loans.remove(loan)
        return loan.fine(day)

# Try it
dune = Book("1", "Dune")
lib = Library([Copy("d1", dune), Copy("d2", dune)])
asha = Member("Asha", limit=1)
assert lib.lend("d1", asha, day=0).due == 14
assert lib.lend("d2", asha, day=0) is None
assert lib.give_back("d1", day=16) == 10
assert asha.loans == []`,
    followUps: [
      {
        q: "Add reservations for a title whose copies are all out.",
        a: "A queue of members per book. When a copy comes back, offer it to the head of that queue before putting it on the shelf.",
      },
      {
        q: "Students may hold five books and pay smaller fines.",
        a: "Give each member a lending policy with the limit and fine rate, so a new kind of member is a new policy and not a subclass chain.",
      },
    ],
    sources: [PY_DATACLASS, DIAGRAMS],
  },
  {
    chapter: 2,
    slug: "vending-machine",
    title: "Design a vending machine",
    difficulty: "Medium",
    prompt:
      "A machine sells drinks. A customer inserts coins, picks a product and gets it with change. Design the classes.",
    requirements: [
      "Accepts coins of 1, 5 and 10.",
      "Refuses a sale if the product is out, the money is short or change cannot be made.",
      "The customer can cancel and get their coins back.",
      "Out of scope to start: card payments and restocking screens.",
    ],
    classes: [
      { name: "VendingMachine", role: "Takes coins and runs a sale." },
      { name: "Inventory", role: "Prices and stock per product." },
      { name: "CoinBank", role: "Coins held, and how to make change." },
    ],
    diagram: `classDiagram
  direction LR
  class VendingMachine {
    +insert(coin)
    +buy(name) list
    +cancel() list
  }
  class Inventory {
    +price(name) int
    +available(name) bool
    +take(name)
  }
  class CoinBank {
    +add(coins)
    +change(amount) list
  }
  VendingMachine *-- Inventory
  VendingMachine *-- CoinBank`,
    patterns: [
      {
        name: "Single responsibility",
        why: "Stock, money and the sale each change for their own reasons.",
      },
      {
        name: "State, if it grows",
        why: "With more steps (selecting, paying, dispensing) each state can become a class. Two states do not need it yet.",
      },
    ],
    code: `class Inventory:
    def __init__(self, stock):
        self.stock = stock  # name -> [price, count]

    def price(self, name):
        return self.stock[name][0]

    def available(self, name):
        return self.stock[name][1] > 0

    def take(self, name):
        self.stock[name][1] -= 1

class CoinBank:
    def __init__(self, coins):
        self.coins = coins  # value -> count

    def add(self, coins):
        for c in coins:
            self.coins[c] = self.coins.get(c, 0) + 1

    def change(self, amount):
        """Largest coins first; exact for 1, 5 and 10. Returns None if short."""
        given = []
        for value in sorted(self.coins, reverse=True):
            use = min(amount // value, self.coins[value])
            given += [value] * use
            amount -= value * use
        if amount:
            return None
        for c in given:
            self.coins[c] -= 1
        return given

class VendingMachine:
    def __init__(self, inventory, bank):
        self.inventory = inventory
        self.bank = bank
        self.inserted = []

    def insert(self, coin):
        if coin not in (1, 5, 10):
            raise ValueError("coin not accepted")
        self.inserted.append(coin)

    def cancel(self):
        coins, self.inserted = self.inserted, []
        return coins

    def buy(self, name):
        if not self.inventory.available(name):
            return None
        extra = sum(self.inserted) - self.inventory.price(name)
        if extra < 0:
            return None
        self.bank.add(self.inserted)
        change = self.bank.change(extra)
        if change is None:
            for c in self.inserted:
                self.bank.coins[c] -= 1
            return None
        self.inserted = []
        self.inventory.take(name)
        return change

# Try it
machine = VendingMachine(Inventory({"cola": [7, 1]}), CoinBank({1: 3}))
machine.insert(10)
assert machine.buy("cola") == [1, 1, 1]
machine.insert(10)
assert machine.buy("cola") is None
assert machine.cancel() == [10]`,
    followUps: [
      {
        q: "Does taking the largest coin first always work?",
        a: "Not for every coin set. With coins 1, 3 and 4, making 6 greedily uses three coins where two threes do, and limited stock can make it fail outright. Use dynamic programming for arbitrary coins.",
      },
      {
        q: "Add card payment.",
        a: "Put payment behind one interface with coin and card versions. The machine asks it to collect the price and to refund.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Change-making problem",
        url: "https://en.wikipedia.org/wiki/Change-making_problem",
      },
      DIAGRAMS,
    ],
  },
  {
    chapter: 2,
    slug: "notification-service",
    title: "Design a notification service",
    difficulty: "Easy",
    prompt:
      "An app tells users about events by email, SMS or push, following each user's choices. Design the classes so new channels are easy to add.",
    requirements: [
      "Each user picks the channels they want.",
      "A failure in one channel does not stop the others.",
      "Adding a channel should not change existing classes.",
      "Out of scope to start: retries, scheduling and templates.",
    ],
    classes: [
      { name: "Channel", role: "Interface: send a text to a user." },
      { name: "Email, Sms", role: "One channel each." },
      { name: "User", role: "Address details and chosen channels." },
      {
        name: "Notifier",
        role: "Sends one message through the user's channels and reports failures.",
      },
    ],
    diagram: `classDiagram
  direction TB
  class Channel {
    <<interface>>
    +send(user, text)
  }
  class Email
  class Sms
  class Notifier {
    +notify(user, text) list
  }
  class User {
    +set channels
  }
  Channel <|.. Email
  Channel <|.. Sms
  Notifier o-- "1..*" Channel
  Notifier ..> User`,
    patterns: [
      {
        name: "Open/closed",
        why: "A new channel is a new class added to the dictionary handed to Notifier.",
      },
      {
        name: "Dependency injection",
        why: "Channels are passed in, so tests use fake ones and send nothing.",
      },
    ],
    code: `from abc import ABC, abstractmethod
from dataclasses import dataclass, field

@dataclass
class User:
    name: str
    channels: list = field(default_factory=list)

class Channel(ABC):
    @abstractmethod
    def send(self, user, text): ...

class Recording(Channel):
    """Stands in for a real provider."""

    def __init__(self, fail=False):
        self.fail = fail
        self.sent = []

    def send(self, user, text):
        if self.fail:
            raise ConnectionError("provider down")
        self.sent.append((user.name, text))

class Notifier:
    def __init__(self, channels):
        self.channels = channels  # name -> Channel

    def notify(self, user, text):
        failed = []
        for name in user.channels:
            try:
                self.channels[name].send(user, text)
            except ConnectionError:
                failed.append(name)
        return failed

# Try it
email, sms = Recording(), Recording(fail=True)
notifier = Notifier({"email": email, "sms": sms})
asha = User("Asha", ["sms", "email"])
assert notifier.notify(asha, "shipped") == ["sms"]
assert email.sent == [("Asha", "shipped")]`,
    followUps: [
      {
        q: "A provider is slow. How do you keep the app fast?",
        a: "Do not send during the request. Put the message on a queue and let workers send, with retries and a limit.",
      },
      {
        q: "A retry sends the same SMS twice.",
        a: "Give each message an id and record what was sent per channel, so a worker skips what already went out.",
      },
    ],
    sources: [PY_ABC, DIAGRAMS],
  },
  {
    chapter: 3,
    slug: "payment-system",
    title: "Design payments for a shop",
    difficulty: "Medium",
    prompt:
      "A shop takes cards and gift cards. An order can be paid with both, and can be cancelled. Design the classes.",
    requirements: [
      "An order can be split across several payments.",
      "If any payment fails, the ones already taken are undone.",
      "Cards can be refunded; gift card balance is put back.",
      "Out of scope to start: currencies and fraud checks.",
    ],
    classes: [
      { name: "PaymentMethod", role: "Interface: charge and undo." },
      { name: "Card", role: "Talks to a gateway that is passed in." },
      { name: "GiftCard", role: "Keeps its balance." },
      { name: "Checkout", role: "Charges each part and undoes on failure." },
    ],
    diagram: `classDiagram
  direction TB
  class PaymentMethod {
    <<interface>>
    +charge(amount) bool
    +undo(amount)
  }
  class Card
  class GiftCard {
    +int balance
  }
  class Gateway {
    <<interface>>
    +charge(amount) bool
    +refund(amount)
  }
  class Checkout {
    +pay(parts) bool
  }
  PaymentMethod <|.. Card
  PaymentMethod <|.. GiftCard
  Card --> Gateway : uses
  Checkout ..> PaymentMethod`,
    patterns: [
      {
        name: "Liskov substitution",
        why: "Both methods can honour charge and undo, so Checkout never asks which it has.",
      },
      {
        name: "Dependency inversion",
        why: "Card depends on a gateway interface, not on one provider's library.",
      },
      { name: "Compensation", why: "Undoing earlier charges stands in for a transaction." },
    ],
    code: `class GiftCard:
    def __init__(self, balance):
        self.balance = balance

    def charge(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True

    def undo(self, amount):
        self.balance += amount

class Card:
    def __init__(self, gateway):
        self.gateway = gateway

    def charge(self, amount):
        return self.gateway.charge(amount)

    def undo(self, amount):
        self.gateway.refund(amount)

class Checkout:
    def pay(self, parts):
        """parts: (method, amount) pairs. All succeed, or none stays charged."""
        done = []
        for method, amount in parts:
            if not method.charge(amount):
                for earlier, taken in reversed(done):
                    earlier.undo(taken)
                return False
            done.append((method, amount))
        return True

# Try it
class Declines:
    def charge(self, amount):
        return False

    def refund(self, amount):
        raise AssertionError("nothing was charged")

gift = GiftCard(30)
assert Checkout().pay([(gift, 20), (Card(Declines()), 50)]) is False
assert gift.balance == 30
assert Checkout().pay([(gift, 30)]) is True
assert gift.balance == 0`,
    followUps: [
      {
        q: "The program dies after the card is charged.",
        a: "Write down each step before doing it, and have a recovery job finish or undo unfinished orders. Send the gateway an idempotency key so a repeat charges once.",
      },
      {
        q: "Undo itself fails.",
        a: "Record it and retry later. Do not lose it in an exception handler, because someone is owed money.",
      },
    ],
    sources: [
      {
        title: "Stripe docs: Idempotent requests",
        url: "https://docs.stripe.com/api/idempotent_requests",
      },
      DIAGRAMS,
    ],
  },
  {
    chapter: 3,
    slug: "logging-framework",
    title: "Design a logging library",
    difficulty: "Medium",
    prompt:
      "Code logs messages with a level. They go to the console, a file or a server, and each destination chooses what it keeps. Design the classes.",
    requirements: [
      "Levels: debug, info, warning, error.",
      "Several destinations, each with its own minimum level.",
      "The message format can be changed.",
      "Out of scope to start: rotation and configuration files.",
    ],
    classes: [
      { name: "Logger", role: "Entry point; hands each record to every handler." },
      { name: "Handler", role: "Filters by level, formats, writes." },
      { name: "Sink", role: "Anything that can accept a line." },
      { name: "Formatter", role: "A function from level and message to text." },
    ],
    diagram: `classDiagram
  direction LR
  class Logger {
    +log(level, message)
  }
  class Handler {
    +Level minimum
    +handle(level, message)
  }
  class Sink {
    <<interface>>
    +write(line)
  }
  class Formatter {
    <<function>>
  }
  Logger o-- "1..*" Handler
  Handler --> Sink : writes to
  Handler --> Formatter : uses`,
    patterns: [
      { name: "Observer", why: "The logger tells every handler and does not care what each does." },
      {
        name: "Interface segregation",
        why: "A sink needs only write(), so a list or a file can be one.",
      },
      { name: "Strategy", why: "The formatter is a swappable function." },
    ],
    code: `from enum import IntEnum

class Level(IntEnum):
    DEBUG = 10
    INFO = 20
    WARNING = 30
    ERROR = 40

def plain(level, message):
    return f"{level.name}: {message}"

class ListSink:
    def __init__(self):
        self.lines = []

    def write(self, line):
        self.lines.append(line)

class Handler:
    def __init__(self, sink, minimum=Level.DEBUG, formatter=plain):
        self.sink = sink
        self.minimum = minimum
        self.formatter = formatter

    def handle(self, level, message):
        if level >= self.minimum:
            self.sink.write(self.formatter(level, message))

class Logger:
    def __init__(self, handlers):
        self.handlers = handlers

    def log(self, level, message):
        for handler in self.handlers:
            handler.handle(level, message)

# Try it
everything, problems = ListSink(), ListSink()
log = Logger([Handler(everything), Handler(problems, Level.ERROR)])
log.log(Level.INFO, "started")
log.log(Level.ERROR, "disk full")
assert everything.lines == ["INFO: started", "ERROR: disk full"]
assert problems.lines == ["ERROR: disk full"]`,
    followUps: [
      {
        q: "Should Logger be a singleton?",
        a: "One shared instance is convenient, but hidden global state makes tests hard. Create it once at start-up and pass it in, or keep named loggers in one registry.",
      },
      {
        q: "Writing to the server is slow.",
        a: "Buffer lines in a queue and write from another thread. Decide what to do when the queue is full: drop or block.",
      },
    ],
    sources: [
      { title: "Python docs: logging", url: "https://docs.python.org/3/library/logging.html" },
      DIAGRAMS,
    ],
  },
];

export const questions: LldQuestion[] = [...questions1to3, ...questions4to7, ...questions8to10];
