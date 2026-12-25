import type { LessonDepth } from "../content/lessonTypes";

export const depth6to10: Record<number, LessonDepth> = {
  6: {
    how: [
      "A table's rows are stored in pages. Without a useful index, a query reads every page.",
      "A B-tree index keeps keys sorted in wide nodes, so even millions of rows are a few levels deep.",
      "A lookup walks down the tree, then follows a pointer to the row. If the index holds every column needed, it can skip that step.",
      "A composite index is sorted by its first column, then the second. It works best when the query fixes the first.",
      "Every insert, update or delete must keep the indexes right.",
      "A transaction makes several changes take effect together; its isolation level decides what others can see meanwhile. PostgreSQL defaults to **read committed**.",
    ],
    example: {
      title: "the 20 newest orders of one customer, out of 10 million",
      steps: [
        "No index: read all rows. At 200 bytes each that is 2 GB, seconds of work for every request.",
        "Index on `(customer_id, created_at)`: descend three or four levels to the customer.",
        "Their orders are already in date order, so read the last 20 entries and stop. No sorting.",
        "The price: each new order also updates this index.",
      ],
    },
    compare: {
      columns: ["Store", "Good for", "Gives up"],
      rows: [
        [
          "Relational",
          "Related data, constraints, flexible queries",
          "Spreading writes over machines takes work",
        ],
        ["Key-value", "Huge volume of lookups by key", "Queries by anything else"],
        [
          "Document",
          "Self-contained records of varying shape",
          "Joins and cross-record guarantees are limited",
        ],
        ["Wide-column", "Heavy appends read in key order", "Queries must be designed in advance"],
      ],
    },
    interview: [
      {
        q: "SQL or NoSQL?",
        a: "Name the access patterns first. Default to relational, and move a specific workload elsewhere when volume or shape demands it.",
      },
      {
        q: "Why not index every column?",
        a: "Each index slows writes and takes space, and some are never used.",
      },
      {
        q: "A transaction is open. Can two requests still oversell?",
        a: "Yes, under read committed, if each reads and then writes a value it computed. Use a conditional or atomic update, a row lock, or a stricter level with retries.",
      },
    ],
  },
  7: {
    how: [
      "The primary records each change in an ordered log.",
      "Replicas receive that log and apply it in the same order.",
      "With synchronous replication the primary waits for a replica to confirm before answering; otherwise it answers first.",
      "The distance a replica trails is its **lag**, and reads from it show the past.",
      "When the primary dies, something must decide that, choose the most up-to-date replica and promote it.",
      "The old primary must be prevented from taking writes before clients are sent to the new one.",
    ],
    example: {
      title: "1,000 writes a second with 200 ms of lag",
      steps: [
        "A replica is about 200 writes behind at any moment.",
        "If the primary's disk is lost now, those acknowledged writes are gone.",
        "A user who saves and reloads within 200 ms may see the old value from a replica.",
        "Making a replica on another continent synchronous would close the gap, but add about 100 ms per commit: one connection then manages about 10 commits a second.",
      ],
    },
    compare: {
      columns: ["Arrangement", "Good for", "Watch out for"],
      rows: [
        [
          "Single leader, asynchronous",
          "Most applications",
          "Stale reads and lost writes at failover",
        ],
        [
          "Single leader, one synchronous",
          "Data that must not be lost",
          "Writes stall if the synchronous replica fails and there is no other",
        ],
        [
          "Multi-leader",
          "Writing in several regions, offline clients",
          "Conflicting writes must be merged",
        ],
        [
          "Leaderless quorum",
          "Staying writable through node failures",
          "Concurrent versions and repair",
        ],
      ],
    },
    interview: [
      {
        q: "Is a replica a backup?",
        a: "No. A bad delete is copied within moments. Keep backups you can restore to a point in time, and test restoring them.",
      },
      {
        q: "How do you stop two primaries?",
        a: "Require a majority to elect one, give the primary a lease it must renew, and **fence** the old one, for example by having storage reject its older token.",
      },
      {
        q: "Do replicas help with writes?",
        a: "No. Every replica applies every write. More write capacity needs sharding or a bigger machine.",
      },
    ],
  },
  8: {
    how: [
      "Choose a shard key that appears in the common queries.",
      "Map each key to one of many fixed buckets, usually by hashing.",
      "Keep a table of which server holds each bucket.",
      "A router looks up the bucket and sends the query to that server.",
      "Queries without the key go to every shard and the results are merged.",
      "To grow, copy whole buckets to new servers and then change the table.",
    ],
    example: {
      title: "4 TB and 20,000 writes a second",
      steps: [
        "Assume a server holds 1 TB comfortably and takes 5,000 writes a second: 4 shards would be full from the start.",
        "Use 8 shards and 1,024 buckets, 128 each.",
        "Growing to 10 servers moves about 20% of the buckets. With `hash % N`, going from 8 to 10 would move about 80% of the keys.",
        "One customer sending 3,000 writes a second is still a problem: the total is fine but their shard is not. Split that key further.",
      ],
    },
    compare: {
      columns: ["Scheme", "Good for", "Weakness"],
      rows: [
        ["Range", "Scans over neighbouring keys", "Rising keys pile onto the last shard"],
        ["Hash", "Even spread", "Range queries ask every shard"],
        ["Directory", "Moving individual tenants", "The map is one more critical system"],
        ["By tenant", "Keeping a customer's data together", "Large customers are uneven"],
      ],
    },
    interview: [
      {
        q: "When would you shard?",
        a: "After indexes, caching, replicas and a bigger machine are not enough, or when the data will clearly outgrow them soon. Say what you expect to run out of.",
      },
      {
        q: "How do you handle a transaction across shards?",
        a: "Best is to choose a key that avoids it. Otherwise use two-phase commit, or a saga with compensating steps.",
      },
      {
        q: "How do you get unique ids across shards?",
        a: "Generate them without coordination, for example time plus a machine number plus a counter, or hand out blocks from a central allocator.",
      },
    ],
  },
  9: {
    how: [
      "Hash each server to many points on a circle.",
      "Hash a key to a point on the same circle.",
      "Walk clockwise to the first server point: that server owns the key.",
      "For copies, keep walking until you have enough **different** machines.",
      "A new server's points take small arcs from many others; only those keys move.",
      "A client finds the owner with a binary search over the sorted points.",
    ],
    example: {
      title: "adding an 11th cache server, with a million keys",
      steps: [
        "On a ring the new server takes about 1/11 of the keys: about 91,000.",
        "With `hash % N`, about 10 in 11 keys change owner: about 909,000 misses at once.",
        "With 100 points per server there are 1,100 points, and a lookup takes about 11 comparisons.",
        "If each old server gives up a little, no single one is stripped.",
      ],
    },
    compare: {
      columns: ["Scheme", "Good for", "Weakness"],
      rows: [
        ["Ring with virtual nodes", "Large, changing clusters", "Ring to store and keep in step"],
        ["Rendezvous", "Small server sets; very simple code", "Looks at every server per lookup"],
        ["Fixed buckets", "Explicit control over placement", "Bucket count chosen up front"],
        [
          "`hash % N`",
          "A set of servers that never changes",
          "Almost everything moves when N changes",
        ],
      ],
    },
    interview: [
      {
        q: "Does it fix a hot key?",
        a: "No. One key has one owner. Replicate that key to several servers or cache it closer to the caller.",
      },
      {
        q: "What are virtual nodes for?",
        a: "They even out arc sizes, spread a failed server's load over many others and let larger machines take more.",
      },
      {
        q: "Who decides which servers are in the ring?",
        a: "A shared membership source or a gossip protocol. If clients disagree, the same key is written in two places.",
      },
    ],
  },
  10: {
    how: [
      "While nodes can talk, they can coordinate and agree.",
      "When the link fails, a node cannot know what the other side accepted.",
      "It must either refuse the request, keeping one history, or answer from what it has, allowing two.",
      "A majority rule lets one side continue: the minority knows it is the minority.",
      "If both sides accepted writes, they are merged when the link returns, by a rule chosen in advance.",
      "Without a partition the same choice appears as latency: waiting for others is slower.",
    ],
    example: {
      title: "three replicas, one of them unreachable",
      steps: [
        "`W = 2, R = 2`: both still work, and every read set overlaps the last write set.",
        "`W = 3, R = 1`: reads work, every write fails.",
        "`W = 1, R = 1`: both work, and a read may miss the newest write.",
        "Across three regions, a majority write waits for the nearest other region: if that is 80 ms away, so is every write.",
      ],
    },
    compare: {
      columns: ["Guarantee", "Good for", "Price"],
      rows: [
        ["Linearizable", "Locks, unique names, balances", "Coordination on every operation"],
        ["Causal", "Comments and replies in order", "Tracking what each write depended on"],
        ["Read-your-writes", "A user seeing their own edits", "Sticky routing or version tracking"],
        ["Eventual", "Counters, likes, caches", "Readers can see old or diverging values"],
      ],
    },
    interview: [
      {
        q: "Is your system CP or AP?",
        a: "Answer per operation. In a shop, adding to a cart can stay available while taking the last item must be consistent.",
      },
      {
        q: "Why is last write wins risky?",
        a: "Clocks on different machines disagree, and the losing write disappears without any error.",
      },
      {
        q: "Does `W + R > N` give strong consistency?",
        a: "Not by itself. Writes that partly fail, concurrent writes and substitute nodes can still produce surprising reads.",
      },
    ],
  },
};
