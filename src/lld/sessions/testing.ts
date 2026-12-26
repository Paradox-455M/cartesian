import { defineAlgorithm, type ArchInput, type Field } from "../../engine/types";
import { scene } from "./scene";

const fields: Field[] = [
  {
    key: "signups",
    label: "Sign-ups",
    kind: "text",
    maxLen: 5,
    allowed: /^[abc]*$/,
    hint: "a, b or c: who signs up",
  },
];
type Input = { signups: string };
const defaultInput: Input = { signups: "aba" };

const beforeSource = `class Mailer:
    sent_for_real = 0

    def send(self, email):
        Mailer.sent_for_real += 1

class Signup:
    def __init__(self):
        self.users = []

    def register(self, email):
        if email in self.users:
            return "taken"
        self.users.append(email)
        mailer = Mailer()
        mailer.send(email)
        return "welcome"`;

const afterSource = `class FakeMailer:
    def __init__(self):
        self.outbox = []

    def send(self, email):
        self.outbox.append(email)

class Signup:
    def __init__(self, mailer):
        self.users = []
        self.mailer = mailer

    def register(self, email):
        if email in self.users:
            return "taken"
        self.users.append(email)
        self.mailer.send(email)
        return "welcome"`;

const arch = (mailer: string): ArchInput => ({
  nodes: [
    { id: "test", label: "Test", x: 12, y: 28, kind: "client" },
    { id: "signup", label: "Signup", x: 50, y: 28 },
    { id: "mailer", label: mailer, x: 87, y: 28, kind: "queue" },
  ],
  links: [
    ["test", "signup"],
    ["signup", "mailer"],
  ],
});

function play(fake: boolean, signups: string) {
  const source = fake ? afterSource : beforeSource;
  const s = scene(source);
  const users: string[] = [];
  const sent: string[] = [];
  if (fake) {
    s.fields.mailer = "outbox: 0";
    s.step("self.mailer = mailer", "The test builds a fake mailer and hands it in.", {
      on: ["signup"],
    });
  } else {
    s.absent.add("mailer");
    s.step("self.users = []", "A test wants to check registering, and nothing else.", {
      on: ["signup"],
    });
  }
  for (const c of signups) {
    const email = `${c}@x.io`;
    const vars = { email };
    s.step("def register", `The test registers ${email}.`, { call: ["test", "signup"], vars });
    if (users.includes(email)) {
      s.output.push("taken");
      s.step('return "taken"', "Already registered.", { call: ["signup", "test"], vars });
      continue;
    }
    users.push(email);
    s.fields.signup = `users: ${users.length}`;
    s.step("self.users.append(email)", "Stored.", { on: ["signup"], vars });
    sent.push(email);
    if (fake) {
      s.fields.mailer = `outbox: ${sent.length}`;
      s.step("self.outbox.append(email)", "The fake just remembers what it was asked to send.", {
        call: ["signup", "mailer"],
        vars,
      });
    } else {
      s.absent.delete("mailer");
      s.step("mailer = Mailer()", "Signup makes its own mailer. The test cannot swap it.", {
        call: ["signup", "mailer"],
        vars,
      });
      s.fields.mailer = `real: ${sent.length}`;
      s.step("Mailer.sent_for_real += 1", "A real email leaves, just because a test ran.", {
        on: ["mailer"],
        vars,
      });
    }
    s.output.push("welcome");
    s.step('return "welcome"', "Done.", { call: ["signup", "test"], vars });
  }
  s.output.push(`real emails sent: ${fake ? 0 : sent.length}`);
  if (fake) s.output.push(`fake outbox: ${sent.join(", ") || "empty"}`);
  s.sum(
    fake
      ? "The test reads the outbox to check exactly what would have gone."
      : "And the test has no good way to check which address got mail.",
    ["test"],
  );
  return s.frames;
}

export const signupBefore = defineAlgorithm<Input>({
  id: "lld-signup-before",
  title: "Before: a hidden dependency",
  blurb: "Signup creates the mailer itself, so testing it sends real mail.",
  badges: ["hard to test"],
  source: beforeSource,
  fields,
  defaultInput,
  arch: () => arch("Mailer"),
  trace: ({ signups }) => play(false, signups),
});

export const signupAfter = defineAlgorithm<Input>({
  id: "lld-signup-after",
  title: "After: a seam for the test",
  blurb: "The mailer is passed in, so a test hands over a fake and looks at what it collected.",
  badges: ["dependency injection", "test double"],
  source: afterSource,
  fields,
  defaultInput,
  arch: () => arch("FakeMailer"),
  trace: ({ signups }) => play(true, signups),
});
