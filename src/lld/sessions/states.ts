import { defineAlgorithm, type ArchInput } from "../../engine/types";
import { scene } from "./scene";

const stateSource = `class Draft:
    def submit(self, doc):
        doc.state = Review()
        return "sent for review"

    def approve(self, doc):
        return "nothing to approve"

    def reject(self, doc):
        return "nothing to reject"

class Review:
    def submit(self, doc):
        return "already in review"

    def approve(self, doc):
        doc.state = Published()
        return "published"

    def reject(self, doc):
        doc.state = Draft()
        return "back to draft"

class Published:
    def submit(self, doc):
        return "already published"

    def approve(self, doc):
        return "already live"

    def reject(self, doc):
        return "too late to reject"

class Document:
    def __init__(self):
        self.state = Draft()

    def submit(self):
        return self.state.submit(self)

    def approve(self):
        return self.state.approve(self)

    def reject(self):
        return self.state.reject(self)`;

type State = "Draft" | "Review" | "Published";
type Action = "submit" | "approve" | "reject";
const ACTIONS: Record<string, Action> = { s: "submit", a: "approve", r: "reject" };
const TABLE: Record<State, Record<Action, [string, State?]>> = {
  Draft: {
    submit: ["sent for review", "Review"],
    approve: ["nothing to approve"],
    reject: ["nothing to reject"],
  },
  Review: {
    submit: ["already in review"],
    approve: ["published", "Published"],
    reject: ["back to draft", "Draft"],
  },
  Published: {
    submit: ["already published"],
    approve: ["already live"],
    reject: ["too late to reject"],
  },
};

const stateArch: ArchInput = {
  nodes: [
    { id: "user", label: "User", x: 12, y: 28, kind: "client" },
    { id: "doc", label: "Document", x: 48, y: 28 },
    { id: "Draft", label: "Draft", x: 86, y: 8 },
    { id: "Review", label: "Review", x: 86, y: 27 },
    { id: "Published", label: "Published", x: 86, y: 46 },
  ],
  links: [
    ["user", "doc"],
    ["doc", "Draft"],
    ["doc", "Review"],
    ["doc", "Published"],
  ],
};

export const stateMachine = defineAlgorithm<{ actions: string }>({
  id: "lld-state",
  title: "State: behaviour that depends on where you are",
  blurb:
    "Each stage of a document is a class. The document forwards every action to its current state object.",
  badges: ["state"],
  source: stateSource,
  fields: [
    {
      key: "actions",
      label: "Actions",
      kind: "text",
      maxLen: 8,
      allowed: /^[sar]*$/,
      hint: "s submit, a approve, r reject",
    },
  ],
  defaultInput: { actions: "asrsar" },
  arch: () => stateArch,
  trace({ actions }) {
    const s = scene(stateSource);
    let state: State = "Draft";
    s.fields.doc = "state: Draft";
    s.step("self.state = Draft()", "A new document starts as a draft.", { on: ["doc", "Draft"] });
    for (const a of actions) {
      const action = ACTIONS[a];
      const vars = { action };
      s.step(`return self.state.${action}(self)`, `${action}(): the document just passes it on.`, {
        call: ["user", "doc"],
        vars,
      });
      const [reply, next]: [string, State?] = TABLE[state][action];
      const from: State = state;
      if (next) {
        state = next;
        s.fields.doc = `state: ${next}`;
        s.step(`doc.state = ${next}()`, `The ${from} state moves the document on.`, {
          call: [from, "doc"],
          on: [next],
          vars,
        });
      }
      s.output.push(reply);
      s.step(`return "${reply}"`, `${from} answers. No if statement chose this.`, {
        call: ["doc", from],
        on: [from],
        vars,
      });
    }
    return s.frames;
  },
});

const commandSource = `class Editor:
    def __init__(self):
        self.text = ""

class Type:
    def __init__(self, char):
        self.char = char

    def run(self, editor):
        editor.text += self.char

    def undo(self, editor):
        editor.text = editor.text[:-1]

class History:
    def __init__(self, editor):
        self.editor = editor
        self.done = []
        self.undone = []

    def execute(self, command):
        command.run(self.editor)
        self.done.append(command)
        self.undone.clear()

    def undo(self):
        if self.done:
            command = self.done.pop()
            command.undo(self.editor)
            self.undone.append(command)

    def redo(self):
        if self.undone:
            command = self.undone.pop()
            command.run(self.editor)
            self.done.append(command)`;

const commandArch: ArchInput = {
  nodes: [
    { id: "keys", label: "Keyboard", x: 12, y: 28, kind: "client" },
    { id: "history", label: "History", x: 50, y: 28 },
    { id: "command", label: "Type", x: 87, y: 8 },
    { id: "editor", label: "Editor", x: 87, y: 46, kind: "store" },
  ],
  links: [
    ["keys", "history"],
    ["history", "command"],
    ["history", "editor"],
    ["command", "editor"],
  ],
};

export const command = defineAlgorithm<{ keys: string }>({
  id: "lld-command",
  title: "Command: actions you can undo",
  blurb:
    "Each keystroke becomes an object that knows how to do and undo itself. Two stacks give undo and redo.",
  badges: ["command"],
  source: commandSource,
  fields: [
    {
      key: "keys",
      label: "Keys",
      kind: "text",
      maxLen: 10,
      allowed: /^[a-z<>]*$/,
      hint: "letters type, < undoes, > redoes",
    },
  ],
  defaultInput: { keys: "cat<<>s" },
  arch: () => commandArch,
  trace({ keys }) {
    const s = scene(commandSource);
    let text = "";
    const done: string[] = [];
    const undone: string[] = [];
    const show = () => {
      s.fields.editor = `"${text}"`;
      s.fields.history = `${done.length} done, ${undone.length} undone`;
    };
    show();
    s.step("self.undone = []", "History holds two stacks of commands.", { on: ["history"] });
    for (const k of keys) {
      if (k === "<") {
        s.step("def undo(self):", "Undo was pressed.", { call: ["keys", "history"] });
        if (done.length) {
          const c = done.pop()!;
          s.fields.command = `char = ${c}`;
          text = text.slice(0, -1);
          show();
          s.step("editor.text = editor.text[:-1]", `The command for "${c}" reverses itself.`, {
            call: ["command", "editor"],
          });
          undone.push(c);
          show();
          s.step("self.undone.append(command)", "Keep it, in case of redo.", {
            on: ["history"],
          });
        } else {
          s.step("if self.done:", "There is nothing to undo.", { on: ["history"] });
        }
      } else if (k === ">") {
        s.step("def redo", "Redo was pressed.", { call: ["keys", "history"] });
        if (undone.length) {
          const c = undone.pop()!;
          s.fields.command = `char = ${c}`;
          text += c;
          show();
          s.step("editor.text += self.char", `Run "${c}" again.`, {
            call: ["command", "editor"],
          });
          done.push(c);
          show();
          s.step("self.done.append(command)", "Back on the done stack.", {
            on: ["history"],
            after: "def redo",
          });
        } else {
          s.step("if self.undone:", "There is nothing to redo.", { on: ["history"] });
        }
      } else {
        s.fields.command = `char = ${k}`;
        s.step("def execute", `Typing "${k}" creates a command object.`, {
          call: ["keys", "history"],
        });
        text += k;
        show();
        s.step("editor.text += self.char", "History runs it, without knowing what it does.", {
          call: ["command", "editor"],
        });
        done.push(k);
        undone.length = 0;
        show();
        s.step("self.undone.clear()", "A new action means the undone ones are gone.", {
          on: ["history"],
        });
      }
      s.output.push(text || "(empty)");
      s.sum(`The text is now "${text}".`, ["editor"]);
    }
    return s.frames;
  },
});
