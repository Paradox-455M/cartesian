import { pySession } from "./python";
import { table, view } from "./sql";

export const counters = pySession<{ requests: string }>({
  id: "db-counter",
  title: "Keeping a stored count honest",
  blurb: "A like count kept beside the post is fast to read, and easy to get wrong on a retry.",
  badges: ["denormalisation"],
  source: `def replay(requests):
    likes = set()          # one row per like: the truth
    naive = stored = 0     # two ways of keeping the count
    for user in requests:
        if user.isupper():            # like
            naive += 1
            if user not in likes:
                likes.add(user)
                stored += 1
        else:                         # unlike
            naive -= 1
            if user.upper() in likes:
                likes.remove(user.upper())
                stored -= 1
    return [[len(likes), stored, naive]]`,
  fields: [
    {
      key: "requests",
      label: "Requests (A = like, a = unlike)",
      kind: "text",
      maxLen: 10,
      allowed: /^[ABCabc]*$/,
      hint: "A, B, C to like and a, b, c to unlike",
    },
  ],
  defaultInput: { requests: "ABAcAba" },
  call: ({ requests }) => `replay(${JSON.stringify(requests)})`,
  run({ requests }, step) {
    const likes = new Set<string>();
    let naive = 0;
    let stored = 0;
    const state = () => ({
      tables: [
        view(
          table(
            "likes",
            ["user"],
            [...likes].map((u) => [u]),
          ),
        ),
      ],
    });
    const vars = () => ({ naive, stored });
    step(
      "likes = set()",
      "The likes table is the truth. Both counters start at 0.",
      state(),
      vars(),
    );
    for (const user of requests) {
      step("for user", `Next request: ${user}.`, state(), vars());
      if (user === user.toUpperCase()) {
        naive++;
        step("naive += 1", "The naive counter goes up for every like request.", state(), vars());
        if (!likes.has(user)) {
          likes.add(user);
          stored++;
          step("stored += 1", `${user} is new, so the careful counter goes up.`, state(), vars());
        } else
          step(
            "if user not in likes",
            `${user} already liked it: a retry. Nothing else changes.`,
            state(),
            vars(),
          );
      } else {
        naive--;
        step("naive -= 1", "The naive counter goes down, liked or not.", state(), vars());
        const name = user.toUpperCase();
        if (likes.delete(name)) {
          stored--;
          step("stored -= 1", `${name}'s like is removed.`, state(), vars());
        } else
          step("if user.upper()", `${name} had not liked it. Nothing to remove.`, state(), vars());
      }
    }
    step(
      "return",
      naive === likes.size
        ? "This time both counters agree with the table."
        : "The naive counter has drifted. Change a count only when a row really changed.",
      {
        tables: [
          view(table("Result", ["likes", "stored", "naive"], [[likes.size, stored, naive]])),
        ],
      },
      vars(),
    );
  },
});

const SENDERS: Record<string, string> = { P: "priya", D: "dev", M: "meera" };

export const partitionKey = pySession<{ chats: string; senders: string; key: string }>({
  id: "db-partition",
  title: "Choose the partition key",
  blurb: "In a partitioned store, a query is cheap when its key says which partition to ask.",
  badges: ["access patterns"],
  source: `def read_chat(messages, key, wanted):
    partitions = {}
    for chat, sender in messages:
        name = chat if key == "chat" else sender
        partitions.setdefault(name, []).append(chat)
    if key == "chat":
        targets = [wanted]
    else:
        targets = list(partitions)
    found = 0
    for name in targets:
        found += partitions.get(name, []).count(wanted)
    return [[len(targets), found]]`,
  fields: [
    {
      key: "chats",
      label: "Chat of each message",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABC]*$/,
      hint: "chats A, B and C",
    },
    {
      key: "senders",
      label: "Sender of each message",
      kind: "text",
      maxLen: 8,
      allowed: /^[PDM]*$/,
      hint: "P = priya, D = dev, M = meera",
    },
    {
      key: "key",
      label: "Partition by",
      kind: "choice",
      options: [
        { value: "chat", label: "chat" },
        { value: "sender", label: "sender" },
      ],
    },
  ],
  defaultInput: { chats: "ABAACBA", senders: "PDMPDMD", key: "sender" },
  call: ({ chats, senders, key }) => {
    const messages = [...chats].map((c, i) => [c, SENDERS[senders[i] ?? "P"]]);
    return `read_chat(${JSON.stringify(messages)}, ${JSON.stringify(key)}, "A")`;
  },
  run({ chats, senders, key }, step) {
    const partitions = new Map<string, string[]>();
    const rows = () => [...partitions].map(([name, list]) => [name, list.join(" ")]);
    const show = (active?: number) => ({
      tables: [
        view(table("partitions", ["partition", "chats stored"], rows()), {
          active: active === undefined ? [] : [active],
        }),
      ],
    });
    step("partitions = {}", "Writing: each message goes to one partition.", show());
    [...chats].forEach((chat, i) => {
      const name = key === "chat" ? chat : SENDERS[senders[i] ?? "P"];
      if (!partitions.has(name)) partitions.set(name, []);
      partitions.get(name)!.push(chat);
      step(
        "partitions.setdefault",
        `Message in chat ${chat} goes to partition ${name}.`,
        show([...partitions.keys()].indexOf(name)),
      );
    });
    const targets = key === "chat" ? ["A"] : [...partitions.keys()];
    step(
      key === "chat" ? "targets = [wanted]" : "targets = list(partitions)",
      key === "chat"
        ? "Reading chat A: the key names the partition."
        : "Reading chat A: it could be in any partition, so all must be asked.",
      show(),
    );
    let found = 0;
    for (const name of targets) {
      found += (partitions.get(name) ?? []).filter((c) => c === "A").length;
      step(
        "found +=",
        `Partition ${name} is read; ${found} message${found === 1 ? "" : "s"} so far.`,
        show([...partitions.keys()].indexOf(name)),
        { found },
      );
    }
    step("return", `${targets.length} partition(s) read to find ${found} message(s).`, {
      tables: [view(table("Result", ["partitions_read", "messages"], [[targets.length, found]]))],
    });
  },
});
