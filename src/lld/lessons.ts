import type { Lesson } from "../content/lessonTypes";
import { lessons4to10 } from "./lessons4to10";

const wiki = (page: string, title: string) => ({
  title: `Wikipedia: ${title}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});
const PY_CLASSES = {
  title: "Python tutorial: Classes",
  url: "https://docs.python.org/3/tutorial/classes.html",
};

const lessons1to3: Lesson[] = [
  {
    n: 1,
    intro:
      "A low level design interview asks you to turn a vague prompt such as “design a parking lot” into **classes that work together**. It rewards clear ownership and code that can change, far more than the number of patterns you can name.",
    sections: [
      {
        heading: "A plan for the 45 minutes",
        body: ["Say what you are doing at each step, so the interviewer can steer you early."],
        bullets: [
          "**Clarify** (5 min): who uses it, what they can do, and what is out of scope.",
          "**Find the objects** (5 min): the nouns in your requirements are candidates, the verbs are methods.",
          "**Relate them** (10 min): who owns whom, and how many of each.",
          "**Write the core** (20 min): the one or two flows that matter, in real code.",
          "**Stress it** (5 min): add a requirement and show what has to change.",
        ],
      },
      {
        heading: "Ownership is the main decision",
        body: [
          "Put behaviour next to the data it needs. A `Member` knows how many books they hold, so the member answers `can_borrow()`. A `Library` that reaches into the member's list to count is doing the member's job.",
        ],
      },
      {
        heading: "Kinds of relationship",
        body: ["Three words cover nearly everything on a class diagram."],
        bullets: [
          "**Composition**: the whole creates and owns the part. A lot and its spots.",
          "**Aggregation**: the whole holds parts that live on without it. A team and its players.",
          "**Association**: two objects know each other. A book and its borrower.",
        ],
      },
    ],
    costs: [
      { op: "Composition", cost: "owns it" },
      { op: "Aggregation", cost: "holds it" },
      { op: "Association", cost: "knows it" },
      { op: "Inheritance", cost: "is a" },
      { op: "Multiplicity", cost: "1, 0..1, *" },
    ],
    pitfalls: [
      "Writing classes before agreeing the requirements.",
      "One `Manager` class that does everything while the others are bags of fields.",
      "Two objects that store the same fact and are updated in different places.",
      "Spending ten minutes on getters and setters instead of the main flow.",
    ],
    deepDive: {
      how: [
        "Write three to five requirements as sentences, and have the interviewer agree them.",
        "Underline the nouns. Drop the ones with no data or behaviour of their own.",
        "For each verb, pick the object that already holds the data it needs.",
        "Draw the classes with arrows, and label each arrow with how many.",
        "Walk one request through your objects out loud before writing code.",
      ],
      example: {
        title: "“A library lends books to members”",
        steps: [
          "Nouns: library, book, member, loan.",
          "Verbs: lend, return, check the member's limit.",
          "The member holds their books, so the limit check lives on `Member`.",
          "Lending changes a book and a member together, so `Library.lend` does both.",
          "If fines or due dates appear, a `Loan` class now has data of its own and is worth adding.",
        ],
      },
      compare: {
        columns: ["Relationship", "Use it when", "Watch out for"],
        rows: [
          ["Composition", "The part makes no sense alone", "Handing the part out to be changed"],
          ["Aggregation", "Parts are shared or outlive the whole", "Unclear who deletes them"],
          ["Association", "Two objects must find each other", "The two sides drifting apart"],
          [
            "Inheritance",
            "Every subtype can stand in for the base",
            "Reusing code is not enough reason",
          ],
        ],
      },
      interview: [
        {
          q: "How many classes should I have?",
          a: "Enough that each has a clear job. For most prompts that is five to ten. Start small and split when a class gets a second job.",
        },
        {
          q: "Should every noun be a class?",
          a: "No. A licence plate can be a string until it has rules of its own.",
        },
      ],
    },
    tryIt:
      "In the parking lot, fill every spot and send one more car. In the library, try to borrow a book someone else has, then return it.",
    sources: [
      wiki("Class_diagram", "Class diagram"),
      wiki("Object_composition", "Object composition"),
      PY_CLASSES,
    ],
  },
  {
    n: 2,
    intro:
      "**SOLID** is five rules of thumb about change. The first two ask: how many reasons does this class have to change, and can I add a feature without editing code that already works?",
    sections: [
      {
        heading: "Single responsibility",
        body: [
          "A class should have **one reason to change**. Pricing, receipt wording and storage change for different people at different times, so they do not belong together.",
          "It does not mean one method per class. Methods that change together should stay together.",
        ],
      },
      {
        heading: "Open for extension, closed for modification",
        body: [
          "Adding a behaviour should mean **adding code**, not editing a working `if` chain. Put the thing that varies behind a method, and give each variant its own class or function.",
        ],
      },
      {
        heading: "When not to bother",
        body: [
          "Two branches that have not changed in a year are fine as an `if`. Reach for separate classes when a third case arrives or the cases grow their own data.",
        ],
      },
    ],
    costs: [
      { op: "Single responsibility", cost: "one reason to change" },
      { op: "Open/closed", cost: "add, don't edit" },
      { op: "Sign of trouble", cost: "if type == …" },
    ],
    pitfalls: [
      "Splitting into many tiny classes that are only ever used together.",
      "Building extension points for changes nobody has asked for.",
      "Moving the `if` chain into a factory and calling it finished: the chain should be a lookup, or live in one place.",
    ],
    deepDive: {
      how: [
        "Ask of a class: who would ask me to change this, and why? Two different answers suggest two classes.",
        "Find the part that differs between cases. Here it is only how the total is computed.",
        "Name a method for it, `apply(amount)`, and write one class per case.",
        "Pass the cases in, so the class that uses them never names them.",
      ],
      example: {
        title: "Adding a student discount",
        steps: [
          "Before: edit `Checkout.place`, add a branch and re-test pricing, printing and saving.",
          "After: write `Student` with `apply`, and add it to the rules passed to `Checkout`.",
          "`Checkout` is not opened, so what worked yesterday still does.",
        ],
      },
      compare: {
        columns: ["Way to vary behaviour", "Good when", "Cost"],
        rows: [
          ["`if` chain", "Two or three stable cases", "Every new case edits old code"],
          ["Dictionary of functions", "Cases are stateless", "No place for shared setup"],
          ["Class per case", "Cases have data or several methods", "More files to follow"],
        ],
      },
      interview: [
        {
          q: "Isn't a class per discount too much?",
          a: "For three fixed percentages, a dictionary is enough. Say so, and say what would make you switch to classes.",
        },
        {
          q: "Where is the `if` that picks the class?",
          a: "Something must choose. Keep that choice in one place at the edge, usually a dictionary or a factory.",
        },
      ],
    },
    tryIt:
      "Run both versions with the same customers. The output is identical; compare which objects you would edit to add a new kind of customer.",
    sources: [
      wiki("Single-responsibility_principle", "Single-responsibility principle"),
      wiki("Open%E2%80%93closed_principle", "Open–closed principle"),
      wiki("SOLID", "SOLID"),
    ],
  },
  {
    n: 3,
    intro:
      "The other three SOLID rules are about **trust between classes**: a subtype keeps the promises of its base, nobody depends on methods they do not use, and high level code does not build its own tools.",
    sections: [
      {
        heading: "Liskov substitution",
        body: [
          "Code written for the base type must keep working with any subtype. A subclass that raises on an inherited method, or demands more than the base did, breaks that promise.",
        ],
      },
      {
        heading: "Interface segregation",
        body: [
          "Prefer several small interfaces to one large one. If a gift card can pay but not be refunded, then paying and refunding are two different abilities.",
          "Python checks no interfaces by default. `typing.Protocol` or `abc.ABC` can write them down.",
        ],
      },
      {
        heading: "Dependency inversion",
        body: [
          "`Order` needs **something that can send**, not the email library. Receive it in the constructor. Production passes a real sender, a test passes a list.",
        ],
      },
    ],
    costs: [
      { op: "Liskov", cost: "subtypes keep promises" },
      { op: "Interface segregation", cost: "small interfaces" },
      { op: "Dependency inversion", cost: "pass it in" },
    ],
    pitfalls: [
      "Overriding a method with `raise NotImplementedError`.",
      "Checking `isinstance` to skip the subtype that does not fit.",
      "Creating the database or mail client inside the class that uses it.",
      "Adding an interface for something that will only ever have one implementation and is easy to test.",
    ],
    deepDive: {
      how: [
        "List what callers of the base type rely on: inputs accepted, results returned, errors raised.",
        "Check each subtype against that list. A failure means it is not really that type.",
        "Split the base by ability, so a class takes on only what it can do.",
        "Have each caller ask for the smallest ability it needs.",
        "Pass collaborators in from outside, and create them where the program starts.",
      ],
      example: {
        title: "Cancelling an order paid partly by gift card",
        steps: [
          "Before: `cancel_order` calls `refund()` on everything and crashes at the gift card.",
          "Any card after it is never refunded, which is worse than the error.",
          "After: a gift card is never added to the refundable list, so the case cannot arise.",
          "The store still has to decide what a gift card customer gets back. That is a requirement to ask about.",
        ],
      },
      compare: {
        columns: ["Fix for an unfit subtype", "Gain", "Cost"],
        rows: [
          [
            "Split the interface",
            "The mistake becomes impossible",
            "Two lists or two types to manage",
          ],
          ["Composition", "No inherited promises at all", "Some forwarding code"],
          ["Return a result, not raise", "Callers handle both outcomes", "Every caller must check"],
        ],
      },
      interview: [
        {
          q: "What is the difference between dependency inversion and dependency injection?",
          a: "Inversion is the rule: depend on an abstraction. Injection is one way to do it: hand the object in, usually through the constructor.",
        },
        {
          q: "Is a square a rectangle?",
          a: "In geometry, yes. In code, not if callers set width and height separately, because a square cannot honour that.",
        },
      ],
    },
    tryIt:
      "In the first session, move the gift card to the front and count how many refunds happen. In the second, try the same payments.",
    sources: [
      wiki("Liskov_substitution_principle", "Liskov substitution principle"),
      wiki("Interface_segregation_principle", "Interface segregation principle"),
      wiki("Dependency_inversion_principle", "Dependency inversion principle"),
      { title: "Python docs: abc", url: "https://docs.python.org/3/library/abc.html" },
    ],
  },
];

export const lldLessons: Lesson[] = [...lessons1to3, ...lessons4to10];

export const lldLessonFor = (n: number) => lldLessons.find((l) => l.n === n);
