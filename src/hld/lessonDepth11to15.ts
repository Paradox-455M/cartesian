import type { LessonDepth } from "../content/lessonTypes";

export const depth11to15: Record<number, LessonDepth> = {
  11: {
    how: [
      "The producer sends a message and the broker stores it before confirming.",
      "A consumer receives it. In a work queue it is hidden from others for a while; in a log the consumer reads from its own position.",
      "The consumer does the work, then acknowledges or advances its position.",
      "If it crashes first, the message is delivered again.",
      "A message that keeps failing is set aside in a dead-letter queue.",
      "Ordering holds within one partition, so related messages share a key.",
    ],
    example: {
      title: "a one-minute burst",
      steps: [
        "Workers handle 1,500 messages a second. Normal traffic is 1,000 a second.",
        "A burst of 5,000 a second lasts one minute, so the backlog grows by 3,500 a second to 210,000.",
        "Afterwards only 500 a second of capacity is spare: draining takes 420 seconds, 7 minutes.",
        "Ask whether a message 7 minutes late is still useful. If not, add workers or shed load.",
      ],
    },
    compare: {
      columns: ["Tool", "Good for", "Gives up"],
      rows: [
        ["Work queue", "Independent tasks, retried one by one", "Replay; ordering is weak"],
        [
          "Partitioned log",
          "Replay, several consumer groups, ordered keys",
          "Parallelism is limited by partitions",
        ],
        [
          "Publish/subscribe",
          "Fanning one event to many services",
          "Each subscriber needs its own buffering",
        ],
        [
          "Direct call",
          "When the caller needs the answer now",
          "Fails when the other side is down or slow",
        ],
      ],
    },
    interview: [
      {
        q: "Can you deliver exactly once?",
        a: "Not across an arbitrary side effect. Deliver at least once and make processing idempotent. Some systems offer exactly-once within their own boundary.",
      },
      {
        q: "How do you publish reliably after a database write?",
        a: "Write the event into an outbox table in the same transaction, and have a relay publish it. The relay may repeat, so consumers deduplicate.",
      },
      {
        q: "The queue keeps growing. What do you do?",
        a: "Check whether consumers are failing or merely slow. Add consumers or partitions, push back on producers, and drop or demote work that has gone stale.",
      },
    ],
  },
  12: {
    how: [
      "Work out who is calling: user, API key or address.",
      "Look up the rule for that caller and endpoint.",
      "Update the counter or bucket in **one atomic step**, for example a script in a shared store.",
      "If there is room, let the request through.",
      "If not, answer `429`, optionally with `Retry-After`.",
      "If the store is unreachable, follow the decision made in advance: allow or refuse.",
    ],
    example: {
      title: "a limit of 100 requests a minute",
      steps: [
        "Fixed window: 100 requests at 0:59 and 100 more at 1:00 are all allowed, 200 in two seconds.",
        "Sliding window counter, 15 s into a minute with 100 last minute and 20 now: 100 × 0.75 + 20 = 95, so 5 more.",
        "Token bucket refilling 1.67 a second with room for 20: a burst of 20 passes, then one about every 0.6 s.",
      ],
    },
    compare: {
      columns: ["Algorithm", "Use when", "Weakness"],
      rows: [
        ["Fixed window", "Rough quotas, simplest code", "Double burst at the boundary"],
        ["Sliding log", "Exact limits, low volume", "Memory per request"],
        ["Sliding window counter", "Smooth limits cheaply", "An estimate, not exact"],
        ["Token bucket", "Bursts are acceptable", "Two settings to tune"],
      ],
    },
    interview: [
      {
        q: "Where do you put the limiter?",
        a: "Coarse limits at the edge to stop floods early; per-user or per-action limits where the service knows enough to judge.",
      },
      {
        q: "A network call per request is too slow. Now what?",
        a: "Let each server take tokens in batches, or give it a share of the limit. You trade accuracy for speed.",
      },
      {
        q: "How is this different from load shedding?",
        a: "A rate limit enforces a caller's allowance. Shedding drops work because the server is overloaded, whoever sent it.",
      },
    ],
  },
  13: {
    how: [
      "A central counter is the baseline: simple and ordered, but every writer depends on it.",
      "Random ids remove the dependency: any server can generate them alone.",
      "Time-based ids put a timestamp first, so new records land together in the index.",
      "A Snowflake-style generator combines time, its machine number and a counter for that millisecond.",
      "Block allocation hands each server a range, so the counter is visited rarely.",
    ],
    example: {
      title: "what fits in 64 bits",
      steps: [
        "One sign bit, 41 bits of milliseconds, 10 bits of machine and 12 of sequence.",
        "41 bits last about 69 years from your chosen start date.",
        "10 bits allow 1,024 generators; 12 allow 4,096 ids per millisecond each, about 4 million a second.",
        "With block allocation instead, 500 ids a second and blocks of 1,000 means one database call every two seconds per server.",
      ],
    },
    compare: {
      columns: ["Scheme", "Good for", "Weakness"],
      rows: [
        ["Database counter", "One database, short ids", "A single point for all writes"],
        ["UUIDv4", "No coordination at all", "128 bits, scattered in indexes"],
        ["UUIDv7", "No coordination, sorts by time", "128 bits, reveals creation time"],
        ["Snowflake-style", "64-bit, roughly ordered", "Needs machine numbers and sane clocks"],
        ["Block allocation", "Short numeric ids", "Gaps, and only loosely ordered"],
      ],
    },
    interview: [
      {
        q: "Why does id order matter to a database?",
        a: "Random keys insert all over a B-tree, touching many pages. Increasing keys append at one end, which is cheaper, though in a sharded store it can create a hot spot.",
      },
      {
        q: "What if the clock jumps back?",
        a: "Wait out a small jump, and refuse to issue after a large one. Never reuse a millisecond with the same machine number.",
      },
      {
        q: "Are ids secret?",
        a: "No. Time and sequence are guessable. Check permissions on every access.",
      },
    ],
  },
  14: {
    how: [
      "The client asks your service for permission to upload.",
      "The service records the intent and returns a signed URL.",
      "The client sends the bytes straight to the object store, in parts if large.",
      "The store splits or copies the data across independent disks and zones.",
      "On completion, your metadata is marked ready.",
      "Downloads use a signed URL or a CDN in front of the store.",
    ],
    example: {
      title: "1 PB of data, and a 5 GB upload",
      steps: [
        "Three copies need 3 PB. Eight data and four parity pieces need 1.5 PB and survive any four losses.",
        "At 50 Mbit/s, 5 GB takes about 13 minutes.",
        "Sent as one request, a failure at the end costs all 13 minutes again.",
        "Sent as 50 parts of 100 MB, it costs at most one part, about 16 seconds.",
      ],
    },
    compare: {
      columns: ["Storage", "Good for", "Weakness"],
      rows: [
        ["Object store", "Large files read whole or by range", "No editing in place"],
        ["Block storage", "Disks for databases and machines", "Attached to one or few machines"],
        ["File system", "Shared folders and existing software", "Harder to scale widely"],
        ["Database column", "Small values changed with their row", "Bloats backups and memory"],
      ],
    },
    interview: [
      {
        q: "Why not put images in the database?",
        a: "They inflate backups and replication, crowd the memory cache, and cost more than object storage.",
      },
      {
        q: "What is the difference between durability and availability?",
        a: "Durability is not losing the data. Availability is being able to read it now. A region outage can hit the second without the first.",
      },
      {
        q: "How do you keep files and metadata consistent?",
        a: "Treat the metadata entry as the commit: create it as pending, mark it ready after the upload, and clean up pending entries and orphan objects.",
      },
    ],
  },
  15: {
    how: [
      "Documents arrive from the source of truth.",
      "An analyser splits text into terms and normalises them.",
      "Each term's list of document ids is updated, kept sorted and compressed.",
      "A query is analysed the same way.",
      "The engine combines the terms' lists and scores the matches.",
      "With shards, each returns its best results and a coordinator merges them.",
    ],
    example: {
      title: "why one slow shard matters",
      steps: [
        "Suppose each shard is slow 1 time in 100.",
        "A query that waits for 1 shard is slow 1% of the time.",
        "Waiting for 20 shards, it is slow about 18% of the time; for 100 shards, about 63%.",
        "So set a deadline and accept partial results, or send a second request to a copy of the slow shard.",
      ],
    },
    compare: {
      columns: ["Approach", "Good for", "Weakness"],
      rows: [
        ["`LIKE` scan", "Small tables", "Reads every row; no ranking"],
        [
          "Database full-text index",
          "Modest search beside your data",
          "Fewer ranking and scaling options",
        ],
        ["Search engine", "Ranking, filters, large volume", "A second copy to keep in step"],
        [
          "Vector search",
          "Matching meaning, not exact words",
          "Approximate; weak on codes and names",
        ],
      ],
    },
    interview: [
      {
        q: "How fresh is the index?",
        a: "Usually seconds behind. If a user must see their own change at once, read that item from the source of truth.",
      },
      {
        q: "Shard by document or by term?",
        a: "By document is the usual choice: writes go to one shard and queries go to all. By term makes queries touch fewer shards but moves large lists around and creates hot terms.",
      },
      {
        q: "How do you know results are good?",
        a: "Judge a fixed set of queries, and watch clicks and reformulations. Latency alone says nothing about quality.",
      },
    ],
  },
};
