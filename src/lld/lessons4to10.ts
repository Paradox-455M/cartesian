import type { Lesson } from "../content/lessonTypes";

const wiki = (page: string, title: string) => ({
  title: `Wikipedia: ${title}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});

export const lessons4to10: Lesson[] = [
  {
    n: 4,
    intro:
      "Good designs let one part change without dragging others with it. The words for this are **low coupling** (parts know little about each other) and **high cohesion** (what is inside a part belongs together).",
    sections: [
      {
        heading: "Composition over inheritance",
        body: [
          "Inheritance fixes a choice at the time you write the class. Composition lets an object be **handed** its behaviour, so two independent choices stay independent.",
          "If you are about to name a class after two things, such as `CsvEmailReport`, they probably want to be two objects.",
        ],
      },
      {
        heading: "DRY, KISS and YAGNI",
        body: ["Three short rules that pull against over engineering as much as against mess."],
        bullets: [
          "**DRY**: each piece of knowledge lives in one place. Two lines that look alike but change for different reasons are not duplication.",
          "**KISS**: choose the plainest design that meets the requirements.",
          "**YAGNI**: do not build for a requirement nobody has stated. Say how you would add it instead.",
        ],
      },
      {
        heading: "Spotting tight coupling",
        body: [
          "A chain such as `order.customer.address.city` means this code knows the shape of three objects. Ask the nearest object for what you need and let it find out.",
        ],
      },
    ],
    costs: [
      { op: "Low coupling", cost: "know little" },
      { op: "High cohesion", cost: "belongs together" },
      { op: "DRY", cost: "one source of truth" },
      { op: "KISS", cost: "plainest thing" },
      { op: "YAGNI", cost: "not until needed" },
    ],
    pitfalls: [
      "A base class that exists only to share a helper method.",
      "Merging two similar functions that then grow flags to behave differently.",
      "Adding interfaces and factories to a program with one implementation and no tests that need them.",
    ],
    deepDive: {
      how: [
        "List the things that can vary independently, here format and destination.",
        "Give each its own small interface.",
        "Build the object from one of each.",
        "Count the classes: they now add up instead of multiplying.",
      ],
      example: {
        title: "Three formats, three destinations",
        steps: [
          "With inheritance: 3 × 3 = 9 subclasses.",
          "With composition: 1 report + 3 formats + 3 destinations = 7 classes.",
          "A fourth format adds one class instead of three.",
        ],
      },
      compare: {
        columns: ["Reuse by", "Good when", "Risk"],
        rows: [
          [
            "Inheritance",
            "A true is-a with shared behaviour",
            "Subclasses depend on base internals",
          ],
          ["Composition", "Behaviour varies or combines", "More objects to wire up"],
          ["A function", "No state is involved", "Long parameter lists"],
        ],
      },
      interview: [
        {
          q: "Is inheritance bad?",
          a: "No. It fits a stable family where every subtype can stand in for the base. It is a poor tool for mixing features.",
        },
        {
          q: "How do you show YAGNI in an interview?",
          a: "Name the extension you are not building and where it would go, then carry on.",
        },
      ],
    },
    tryIt:
      "Run all four choices in both sessions. The output matches; compare how many classes each needed.",
    sources: [
      wiki("Composition_over_inheritance", "Composition over inheritance"),
      wiki("Coupling_(computer_programming)", "Coupling"),
      wiki("Don%27t_repeat_yourself", "Don't repeat yourself"),
      wiki("You_aren%27t_gonna_need_it", "You aren't gonna need it"),
    ],
  },
  {
    n: 5,
    intro:
      "Creational patterns answer one question: **who decides which object to build, and how?** Keeping that decision in one place means the rest of the code does not care about concrete classes.",
    sections: [
      {
        heading: "Factory",
        body: [
          "One function or object turns a description, such as a file name, into the right class. Callers use the result through its methods.",
        ],
      },
      {
        heading: "Builder",
        body: [
          "For an object with many optional parts and rules between them, collect the choices first and check them in `build()`. In Python, keyword arguments often do the same job with less code, so say why you need a builder.",
        ],
      },
      {
        heading: "Singleton",
        body: [
          "Exactly one instance, reached from anywhere. It is global state: tests interfere with each other and dependencies are hidden. Usually it is better to create one object at start-up and pass it in. In Python a module-level instance is the simplest form.",
        ],
      },
    ],
    costs: [
      { op: "Factory", cost: "pick the class" },
      { op: "Builder", cost: "assemble in steps" },
      { op: "Singleton", cost: "only one" },
    ],
    pitfalls: [
      "A factory for a class that has no variants.",
      "A builder that lets `build()` return a half made object.",
      "A singleton used so that a dependency need not be passed.",
    ],
    deepDive: {
      how: [
        "Find where `if` chooses a class. Move it to one place.",
        "Replace the chain with a table from name to class.",
        "Decide what an unknown name does: return nothing or raise.",
        "Let callers depend only on the methods the products share.",
      ],
      example: {
        title: "Adding an XML parser",
        steps: [
          "Write `XmlParser` with `parse`.",
          "Add one entry to the factory's table.",
          "`load` is untouched and `.xml` files start working.",
        ],
      },
      compare: {
        columns: ["Need", "Use", "Cost"],
        rows: [
          ["Class depends on input", "Factory", "One more indirection"],
          ["Many optional parts with rules", "Builder", "A second class to maintain"],
          ["One shared resource", "Create once and pass it", "Wiring at start-up"],
        ],
      },
      interview: [
        {
          q: "Is a singleton thread safe?",
          a: "Not by itself. Two threads can both see no instance and both create one. Create it before threads start, or lock around creation.",
        },
        {
          q: "Factory method or abstract factory?",
          a: "A factory method makes one product. An abstract factory makes a family that must match, such as a button and a checkbox for one platform.",
        },
      ],
    },
    tryIt:
      "Ask the factory for an XML file. In the builder, leave the size unchosen, then add four toppings.",
    sources: [
      wiki("Factory_method_pattern", "Factory method pattern"),
      wiki("Builder_pattern", "Builder pattern"),
      wiki("Singleton_pattern", "Singleton pattern"),
    ],
  },
  {
    n: 6,
    intro:
      "Structural patterns are ways of **fitting objects together**: wrapping one to add to it, translating one interface into another, or treating a group like a single thing.",
    sections: [
      {
        heading: "Decorator",
        body: [
          "A wrapper with the same interface as what it wraps. It adds something before or after passing the call on, so features stack in any order.",
        ],
      },
      {
        heading: "Adapter",
        body: [
          "A thin class that makes something you cannot change look like what your code expects. Translate names, units and errors there and nowhere else.",
        ],
      },
      {
        heading: "Composite and facade",
        body: [
          "**Composite** gives a leaf and a group the same methods, as with files and folders. **Facade** offers one simple method in front of several objects, such as `place_order()` over stock, payment and shipping.",
        ],
      },
    ],
    costs: [
      { op: "Decorator", cost: "wrap and add" },
      { op: "Adapter", cost: "translate" },
      { op: "Composite", cost: "one and many alike" },
      { op: "Facade", cost: "simple front door" },
    ],
    pitfalls: [
      "Decorators where a list of add-ons with prices would do.",
      "An adapter that quietly rounds or drops an error.",
      "A facade that grows into a class that does everything.",
    ],
    deepDive: {
      how: [
        "Write down the interface your code wants.",
        "For an adapter, implement it by calling the foreign object and converting both ways.",
        "For a decorator, implement it by holding another of the same interface.",
        "Check that callers cannot tell the wrapper from the real thing.",
      ],
      example: {
        title: "Milk, syrup, milk",
        steps: [
          "Three wrappers around one coffee.",
          "`cost()` travels inward to the coffee, which answers 50.",
          "On the way out each adds its own price: 60, 75, 85.",
        ],
      },
      compare: {
        columns: ["Pattern", "Interface", "Purpose"],
        rows: [
          ["Decorator", "Same as the wrapped", "Add behaviour"],
          ["Adapter", "Different from the wrapped", "Make it fit"],
          ["Facade", "New and smaller", "Hide several objects"],
        ],
      },
      interview: [
        {
          q: "Decorator or subclass?",
          a: "A subclass for one fixed addition. Decorators when additions combine at run time.",
        },
        {
          q: "Where do errors from the old library go?",
          a: "The adapter turns them into the errors or results your code already handles.",
        },
      ],
    },
    tryIt:
      "Change the order of the extras and watch the calls. In the adapter, try an amount that is not a whole rupee.",
    sources: [
      wiki("Decorator_pattern", "Decorator pattern"),
      wiki("Adapter_pattern", "Adapter pattern"),
      wiki("Composite_pattern", "Composite pattern"),
      wiki("Facade_pattern", "Facade pattern"),
    ],
  },
  {
    n: 7,
    intro:
      "Two patterns appear in almost every design interview. **Strategy** swaps how something is done. **Observer** lets many objects hear about an event without the source knowing them.",
    sections: [
      {
        heading: "Strategy",
        body: [
          "Pull the part that varies, such as pricing or matching, into an object with one method, and hand it in. In Python a function is often enough.",
        ],
      },
      {
        heading: "Observer",
        body: [
          "A subject keeps a list of subscribers and calls each on change. New reactions are added by subscribing, not by editing the subject.",
        ],
      },
    ],
    costs: [
      { op: "Strategy", cost: "swap the how" },
      { op: "Observer", cost: "publish to many" },
      { op: "Sign for strategy", cost: "if mode == …" },
    ],
    pitfalls: [
      "Strategies that need the context's private data, which is coupling in disguise.",
      "An observer that throws and stops the others from hearing.",
      "Subscribers that are never removed, so they are never freed.",
      "Relying on the order observers are called in.",
    ],
    deepDive: {
      how: [
        "Name the single method every variant provides.",
        "Move each branch into its own object with that method.",
        "Pass one in through the constructor.",
        "For events, replace direct calls with a loop over subscribers.",
      ],
      example: {
        title: "A price crosses the limit",
        steps: [
          "The feed calls `set_price(55)`.",
          "The stock calls `update` on each watcher.",
          "The display records it; the alert compares it with its limit and fires.",
        ],
      },
      compare: {
        columns: ["Pattern", "Who chooses", "How many"],
        rows: [
          ["Strategy", "The code that builds the object", "One at a time"],
          ["Observer", "Each subscriber, by signing up", "Any number"],
          ["State", "The object itself, as it changes", "One at a time"],
        ],
      },
      interview: [
        {
          q: "What if a subscriber is slow?",
          a: "Calls run one after another, so it delays the rest. Put events on a queue and deliver them on other threads.",
        },
        {
          q: "How is strategy different from state?",
          a: "Same shape, different owner of the choice. A strategy is picked from outside; a state replaces itself.",
        },
      ],
    },
    tryIt:
      "Switch strategies with the same prices. In the observer, set the limit so only the last price raises an alert.",
    sources: [
      wiki("Strategy_pattern", "Strategy pattern"),
      wiki("Observer_pattern", "Observer pattern"),
    ],
  },
  {
    n: 8,
    intro:
      "**State** is for objects whose behaviour depends on the stage they are in. **Command** turns a request into an object, so it can be stored, queued or undone.",
    sections: [
      {
        heading: "State",
        body: [
          "Instead of every method testing a status field, make one class per stage with the same methods. Changing stage means replacing the object.",
          "Draw the states and arrows first. Ask what happens for every action in every state, including the ones that should be refused.",
        ],
      },
      {
        heading: "Command",
        body: [
          "A command holds what it needs to run, and often to undo. A history of commands gives undo and redo; a queue of them gives deferred work.",
        ],
      },
    ],
    costs: [
      { op: "State", cost: "a class per stage" },
      { op: "Command", cost: "a request as object" },
      { op: "Undo", cost: "two stacks" },
    ],
    pitfalls: [
      "State classes for a two-value flag.",
      "Forgetting what an action does in the states where it is not allowed.",
      "An undo that recomputes the old value instead of remembering it.",
      "Keeping the redo stack after a new action.",
    ],
    deepDive: {
      how: [
        "List the states and the actions.",
        "Fill in a table: state by action gives reply and next state.",
        "Turn each row into a class.",
        "Forward each action from the context to the current state.",
      ],
      example: {
        title: "Undo then type",
        steps: [
          "Type `cat`: three commands on the done stack.",
          "Undo twice: the text is `c` and two commands wait on the undone stack.",
          "Type `s`: the text is `cs` and the undone stack is emptied.",
        ],
      },
      compare: {
        columns: ["Way to undo", "Gain", "Cost"],
        rows: [
          ["Reverse each command", "Little memory", "Every command needs a correct inverse"],
          ["Save snapshots", "Simple and safe", "Memory grows with document size"],
          ["Replay from the start", "No inverses", "Slow for long histories"],
        ],
      },
      interview: [
        {
          q: "State pattern or a transition table?",
          a: "A table is shorter when states only differ in which move is allowed. Classes help when each state has real behaviour.",
        },
        {
          q: "Who performs the transition?",
          a: "Either the state or the context. Pick one and keep every transition there.",
        },
      ],
    },
    tryIt:
      "Find an action each state refuses. In the editor, undo everything, then redo past the end.",
    sources: [wiki("State_pattern", "State pattern"), wiki("Command_pattern", "Command pattern")],
  },
  {
    n: 9,
    intro:
      "Once two threads share data, a correct looking method can be wrong. The usual fault is **check, then act**: something changes between looking and writing.",
    sections: [
      {
        heading: "Race conditions",
        body: [
          "A thread can be paused between any two steps. The sessions mark that point with `yield` so you can choose the order yourself. Real threads do not announce it.",
        ],
      },
      {
        heading: "Locks",
        body: [
          "A lock lets one thread at a time run a **critical section**. In Python write `with self.lock:` using `threading.Lock`, which releases even if the code raises. The session's boolean flag shows the idea and would not be safe with real threads.",
          "Python's global interpreter lock does not make your method atomic.",
        ],
      },
      {
        heading: "Deadlock",
        body: [
          "Two threads each hold one lock and wait for the other's. Avoid it by always taking locks in the same order, or by holding only one.",
        ],
      },
    ],
    costs: [
      { op: "Race", cost: "order decides result" },
      { op: "Lock", cost: "one at a time" },
      { op: "Deadlock", cost: "each waits forever" },
      { op: "Atomic", cost: "cannot be split" },
    ],
    pitfalls: [
      "Locking the write but not the check before it.",
      "Holding a lock while calling the network.",
      "One lock for everything when the data splits cleanly, per seat or per user.",
      "Assuming a test that passed once proves there is no race.",
    ],
    deepDive: {
      how: [
        "Find the data more than one thread touches.",
        "Find every read that a later write depends on.",
        "Put the read and the write under the same lock.",
        "Keep the section short, with no waiting inside it.",
      ],
      example: {
        title: "Two withdrawals of 80 from 100",
        steps: [
          "A checks and remembers 100.",
          "B checks and remembers 100.",
          "A writes 20. B writes 20. Both are told they were paid 80.",
          "With a lock, B waits, then reads 20 and is refused.",
        ],
      },
      compare: {
        columns: ["Tool", "Use for", "Cost"],
        rows: [
          ["Lock", "Guarding related fields", "Waiting"],
          ["Thread safe queue", "Handing work between threads", "Only for hand-offs"],
          ["Database conditional update", "Several servers", "A round trip"],
          ["Immutable objects", "Sharing without locks", "Copies on change"],
        ],
      },
      interview: [
        {
          q: "Does a lock help across two servers?",
          a: "No. It lives in one process. Use the database's transactions or conditional writes, or a distributed lock with fencing.",
        },
        {
          q: "Optimistic or pessimistic locking?",
          a: "Pessimistic locks first. Optimistic writes only if nothing changed and retries otherwise, which suits rare conflicts.",
        },
      ],
    },
    tryIt:
      "Find a schedule in the first session that gives the right answer, and one that does not. Then try both in the second.",
    sources: [
      wiki("Race_condition", "Race condition"),
      wiki("Time-of-check_to_time-of-use", "Time-of-check to time-of-use"),
      wiki("Deadlock_(computer_science)", "Deadlock"),
      { title: "Python docs: threading", url: "https://docs.python.org/3/library/threading.html" },
    ],
  },
  {
    n: 10,
    intro:
      "Testable code is code whose **inputs and effects you can control**. Interviewers like it because it is the everyday payoff of the principles in earlier chapters.",
    sections: [
      {
        heading: "Seams",
        body: [
          "A seam is a place where a test can swap one thing for another. A constructor parameter is the plainest one. Mail, network, database, clock and random numbers are what you usually want to swap.",
        ],
      },
      {
        heading: "Test doubles",
        body: ["Stand-ins for the real collaborator."],
        bullets: [
          "**Stub**: returns a prepared answer.",
          "**Fake**: a working, simpler version, such as a dictionary for a database.",
          "**Mock**: records calls so the test can check them.",
        ],
      },
      {
        heading: "Time and chance",
        body: [
          "Code that reads the clock or rolls dice gives different results each run. Pass in a clock or a roller and the test chooses the values.",
        ],
      },
    ],
    costs: [
      { op: "Seam", cost: "place to swap" },
      { op: "Stub", cost: "canned answer" },
      { op: "Fake", cost: "simple real thing" },
      { op: "Mock", cost: "checks calls" },
    ],
    pitfalls: [
      "Tests that send real mail or charge real cards.",
      "Mocking so much that the test only repeats the code.",
      "`sleep()` in a test to wait for time to pass.",
      "Testing private methods instead of behaviour.",
    ],
    deepDive: {
      how: [
        "List what the method reads and what it changes outside itself.",
        "Accept each of those through the constructor.",
        "In the test, pass doubles you can inspect.",
        "Assert on results and effects, not on how they were produced.",
      ],
      example: {
        title: "Testing a sign-up",
        steps: [
          "Pass a `FakeMailer`.",
          "Register `a@x.io` twice.",
          "Check the second reply is `taken` and the outbox holds one address.",
        ],
      },
      compare: {
        columns: ["Test", "Covers", "Speed"],
        rows: [
          ["Unit", "One class with doubles", "Fast"],
          ["Integration", "Real database or queue", "Slower"],
          ["End to end", "The whole system", "Slowest, most brittle"],
        ],
      },
      interview: [
        {
          q: "How would you test this design?",
          a: "Name the main behaviour and two edge cases, and say which collaborators you would fake.",
        },
        {
          q: "Is dependency injection needed in Python, where you can patch anything?",
          a: "Patching works but ties the test to import paths and internals. Passing the object in shows the dependency to readers too.",
        },
      ],
    },
    tryIt:
      "Compare the last lines of output: how many real emails each version sent for the same sign-ups.",
    sources: [
      wiki("Test_double", "Test double"),
      wiki("Dependency_injection", "Dependency injection"),
      {
        title: "Python docs: unittest.mock",
        url: "https://docs.python.org/3/library/unittest.mock.html",
      },
    ],
  },
];
