import type { Lesson } from "../content/lessonTypes";

export const lessons13to20: Lesson[] = [
  {
    n: 13,
    intro:
      "Every record needs a name that no other record has. One database counter does that until the day you have many writers, and then **generating identifiers** becomes a design choice.",
    sections: [
      {
        heading: "What do you need from an id?",
        body: ["Decide which of these matter before picking a scheme:"],
        bullets: [
          "Uniqueness across servers.",
          "Rough time ordering, which keeps database indexes compact.",
          "Size: 64 bits or 128.",
          "Whether outsiders may guess the next one.",
        ],
      },
      {
        heading: "Common schemes",
        body: [
          "**Random UUIDs** need no coordination but are large and arrive in random order. **UUIDv7** puts a timestamp first, so they sort by creation time.",
          "**Snowflake-style** ids pack a timestamp, a machine number and a sequence into 64 bits. **Block allocation** has each server reserve a range from a central counter.",
        ],
      },
      {
        heading: "Clocks",
        body: [
          "Time-based ids trust the clock. Clocks drift and are corrected, sometimes backwards, so a generator should refuse or wait rather than reuse a millisecond. Two machines must also never share a machine number.",
        ],
      },
    ],
    costs: [
      { op: "Snowflake capacity", cost: "4,096 ids/ms per machine", note: "12 sequence bits" },
      { op: "41 bits of milliseconds", cost: "≈ 69 years" },
      { op: "Block of size B", cost: "1 database call per B ids" },
    ],
    pitfalls: [
      "Exposing sequential ids, which reveals how many records you have and invites guessing.",
      "Treating time-ordered ids as an exact order of events across machines.",
      "Passing 64-bit ids to JavaScript as numbers, which silently loses precision.",
    ],
    tryIt:
      "Send more requests in one millisecond than the counter allows. Then crash a server holding a block and count the ids wasted.",
    sources: [
      { title: "RFC 9562: UUIDs", url: "https://www.rfc-editor.org/rfc/rfc9562" },
      { title: "Wikipedia: Snowflake ID", url: "https://en.wikipedia.org/wiki/Snowflake_ID" },
    ],
  },
  {
    n: 14,
    intro:
      "Images, videos and backups do not belong in a database. An **object store** keeps large files by key, cheaply and durably, and leaves the database to hold the facts about them.",
    sections: [
      {
        heading: "The object model",
        body: [
          "Objects are written whole, read by key, and usually not modified in place. A separate metadata service maps each key to where its pieces live.",
        ],
      },
      {
        heading: "Staying durable",
        body: [
          "Keeping three copies is simple and fast to read. **Erasure coding** splits data into pieces plus parity, so it survives losses with far less space, at the price of extra work to rebuild.",
          "Pieces must sit in independent places, and checksums with background scans catch silent corruption before too many pieces are bad.",
        ],
      },
      {
        heading: "Moving large files",
        body: [
          "Upload in parts, in parallel, and retry only what failed. Give clients short-lived **signed URLs** so bytes flow directly to storage instead of through your servers.",
        ],
      },
    ],
    costs: [
      { op: "3 copies", cost: "3.0× space", note: "survives 2 losses" },
      { op: "4 data + 2 parity", cost: "1.5× space", note: "survives 2 losses" },
      { op: "Rebuilding one erasure-coded piece", cost: "read 4 others" },
    ],
    pitfalls: [
      "Abandoned part uploads that are billed forever without a cleanup rule.",
      "Treating durability as backup. A delete or overwrite is durable too.",
      "Public buckets and long-lived links.",
    ],
    tryIt:
      "Drop the connection near the end of a large upload in each mode. Then fail disks until each storage scheme loses the object.",
    sources: [
      {
        title: "Amazon S3: multipart upload",
        url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html",
      },
      { title: "Wikipedia: Erasure code", url: "https://en.wikipedia.org/wiki/Erasure_code" },
    ],
  },
  {
    n: 15,
    intro:
      "Finding documents that contain some words cannot mean reading every document. Search engines build an **inverted index** ahead of time, then spend the query on ranking.",
    sections: [
      {
        heading: "Building the index",
        body: [
          "Text is split into terms and normalised: lower-cased, sometimes stemmed. Each term points to the list of documents containing it. A query intersects or merges those lists.",
        ],
      },
      {
        heading: "Ranking",
        body: [
          "Matching is only the start. Scores favour terms that are frequent in a document and rare overall, as in **BM25**, then mix in signals such as freshness and popularity.",
        ],
      },
      {
        heading: "At scale",
        body: [
          "Indexes are usually split by document, so each query is sent to every shard and the results merged: **scatter and gather**. Latency then depends on the slowest shard.",
          "The index is a copy of the data, updated shortly after writes. Treat the database as the source of truth.",
        ],
      },
      {
        heading: "Searching by meaning",
        body: [
          "An **embedding** model turns text or images into a list of numbers so that similar things land close together. **Vector search** finds the nearest ones.",
          "Comparing a query with every vector is exact but slow at scale. An **approximate** index such as HNSW, a layered graph, or IVF, which searches only nearby clusters, is far faster and occasionally misses a true neighbour.",
          "Keyword and vector search fail differently, so many systems run both and combine the results.",
        ],
      },
    ],
    costs: [
      { op: "Look up one term", cost: "≈ O(1)", note: "plus reading its list" },
      { op: "Intersect two sorted lists", cost: "O(a + b)" },
      { op: "Query over N document shards", cost: "N requests" },
    ],
    pitfalls: [
      "Using `LIKE '%word%'` on a large table as a search engine.",
      "No timeout on shards, so one slow node sets every query's latency.",
      "Forgetting to remove deleted or private documents from the index.",
    ],
    tryIt:
      "Search for two words and watch the lists intersect. Then make one shard slow and tune the timeout.",
    sources: [
      { title: "Wikipedia: Okapi BM25", url: "https://en.wikipedia.org/wiki/Okapi_BM25" },
      {
        title: "The Tail at Scale (paper)",
        url: "https://research.google/pubs/the-tail-at-scale/",
      },
      { title: "HNSW (paper)", url: "https://arxiv.org/abs/1603.09320" },
      { title: "pgvector: indexing and recall", url: "https://github.com/pgvector/pgvector" },
    ],
  },
  {
    n: 16,
    intro:
      "HTTP is built for the client to ask. Chat, notifications and live scores need the server to **speak first**, which means holding connections open and knowing where each user is.",
    sections: [
      {
        heading: "Four techniques",
        body: ["From simplest to most capable:"],
        bullets: [
          "**Short polling**: ask on a timer.",
          "**Long polling**: ask, and the server replies when it has something.",
          "**Server-sent events**: one long response streaming updates one way.",
          "**WebSockets**: one connection carrying messages both ways.",
        ],
      },
      {
        heading: "Holding connections",
        body: [
          "A connection lives on one particular server. A registry records which, and publish/subscribe carries messages between servers. Gateways should hold connections and little else, so they rarely need redeploying.",
        ],
      },
      {
        heading: "Delivery",
        body: [
          "Connections drop constantly on mobile. Store messages durably, number them, and let a reconnecting client ask for everything after the last one it has. Heartbeats detect connections that have silently died.",
        ],
      },
    ],
    costs: [
      { op: "Short polling", cost: "1 request per interval", note: "even when nothing happens" },
      { op: "Average wait with interval T", cost: "≈ T/2" },
      { op: "Idle WebSocket", cost: "memory only" },
    ],
    pitfalls: [
      "All clients reconnecting at the same instant after a restart.",
      "Assuming a message pushed is a message received.",
      "Proxies that close quiet connections because no heartbeat is sent.",
    ],
    tryIt:
      "Compare requests and waiting time across the three methods. Then send messages while Bob is offline.",
    sources: [
      {
        title: "MDN: WebSockets API",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API",
      },
      {
        title: "MDN: server-sent events",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events",
      },
    ],
  },
  {
    n: 17,
    intro:
      "Some decisions must be made **once**: who is the leader, who holds the lock, what order things happened. Consensus lets a group of machines agree even while some of them fail.",
    sections: [
      {
        heading: "Majorities",
        body: [
          "A decision needs more than half of the cluster. Any two majorities share a member, so two conflicting decisions cannot both pass. This is why clusters have an odd number of nodes.",
        ],
      },
      {
        heading: "Raft in outline",
        body: [
          "One leader takes all writes and copies them to followers. An entry is committed once a majority has it. If followers stop hearing from the leader, one starts a new **term** and asks for votes.",
          "You rarely implement this yourself. Use a service such as etcd or ZooKeeper.",
        ],
      },
      {
        heading: "Locks across machines",
        body: [
          "A distributed lock is a **lease** that expires, because its holder may die. But a paused holder may wake after expiry, so the protected resource should reject anything carrying an older **fencing token**.",
        ],
      },
    ],
    costs: [
      { op: "Commit a write", cost: "1 round trip to a majority" },
      { op: "Failures tolerated by 2f+1 nodes", cost: "f" },
      { op: "3 nodes vs 4 nodes", cost: "both tolerate 1" },
    ],
    pitfalls: [
      "Putting high-volume application data through the consensus system.",
      "Trusting a lock alone to protect storage.",
      "Spreading a cluster over two sites, where losing the larger one loses the majority.",
    ],
    tryIt:
      "Take nodes down until no leader can be elected. Then let a worker sleep through its lease with fencing off and on.",
    sources: [
      { title: "The Raft consensus algorithm", url: "https://raft.github.io/" },
      {
        title: "Martin Kleppmann: how to do distributed locking",
        url: "https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html",
      },
    ],
  },
  {
    n: 18,
    intro:
      "Splitting a system into services lets teams work and deploy separately. The price is that one business action now crosses **several databases**, with a network in between.",
    sections: [
      {
        heading: "Before you split",
        body: [
          "A well-organised single application is easier to run. Split when parts need to scale or release independently, and give each service its own data, or they stay coupled through the database.",
        ],
      },
      {
        heading: "Sagas",
        body: [
          "A **saga** is a chain of local transactions, each with a compensating action. A coordinator can direct the steps, or each service can react to the previous one's events.",
          "Other requests can see the in-between states, so model them explicitly, for example an order marked `pending`.",
        ],
      },
      {
        heading: "Publishing reliably",
        body: [
          "Writing to your database and publishing an event are two operations that can half-fail. The **outbox** pattern writes the event in the same transaction and publishes it afterwards, at least once.",
        ],
      },
    ],
    costs: [
      { op: "Call within a process", cost: "≈ ns" },
      { op: "Call between services", cost: "≈ ms, and it can fail" },
      { op: "Availability of 3 services at 99.9% in series", cost: "≈ 99.7%" },
    ],
    pitfalls: [
      "Long chains of synchronous calls, where one slow service stalls all.",
      "Compensations that are not idempotent or can themselves fail unnoticed.",
      "Two services writing the same table.",
    ],
    tryIt:
      "Fail each step of the saga and watch what is undone. Then crash between saving and publishing with and without the outbox.",
    sources: [
      { title: "microservices.io: saga", url: "https://microservices.io/patterns/data/saga.html" },
      {
        title: "microservices.io: transactional outbox",
        url: "https://microservices.io/patterns/data/transactional-outbox.html",
      },
    ],
  },
  {
    n: 19,
    intro:
      "Large systems always have something broken. **Reliability** means the failure of one part stays small: requests give up quickly, retries stay polite and the rest keeps working.",
    sections: [
      {
        heading: "Set a target",
        body: [
          "An availability objective is a budget for failure. 99.9% allows about 43 minutes of downtime a month. Spend effort where the budget is being used up.",
        ],
      },
      {
        heading: "Contain the damage",
        body: ["The basic tools:"],
        bullets: [
          "**Timeouts** on every remote call.",
          "**Retries** with backoff and jitter, limited in number, only for safe operations.",
          "**Circuit breakers** that stop calling a failing dependency.",
          "**Load shedding** that rejects low-priority work first.",
          "**Bulkheads**: separate pools, so one dependency cannot use every worker.",
        ],
      },
      {
        heading: "Degrade, do not collapse",
        body: [
          "Decide what the product does without each dependency: cached results, a hidden panel, or a queued action. Then test it by breaking things on purpose.",
        ],
      },
    ],
    costs: [
      { op: "99.9% availability", cost: "≈ 43 min down per month" },
      { op: "99.99% availability", cost: "≈ 4 min down per month" },
      { op: "3 retries at each of 3 layers", cost: "up to 64× load", note: "4³ attempts" },
    ],
    pitfalls: [
      "Retrying at every layer.",
      "A fallback that is never exercised until the outage.",
      "A health check that fails because a shared dependency is down, removing every server.",
    ],
    tryIt:
      "Watch the breaker open, test and close. Then compare the retry strategies: backoff alone delays the crowd but keeps it together, and jitter splits it up.",
    sources: [
      {
        title: "Google SRE book: addressing cascading failures",
        url: "https://sre.google/sre-book/addressing-cascading-failures/",
      },
      {
        title: "Amazon Builders' Library: timeouts, retries and backoff with jitter",
        url: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/",
      },
    ],
  },
  {
    n: 20,
    intro:
      "You cannot fix what you cannot see. **Observability** is being able to ask what a running system is doing, and why, without shipping new code to find out.",
    sections: [
      {
        heading: "Three signals",
        body: ["Each answers a different question:"],
        bullets: [
          "**Metrics**: cheap numbers over time. Is something wrong?",
          "**Logs**: detailed events. What exactly happened?",
          "**Traces**: one request's path across services. Where did the time go?",
        ],
      },
      {
        heading: "What to measure",
        body: [
          "For a service, start with latency, traffic, errors and saturation. Report latency as **percentiles**: averages hide the slow requests that users complain about.",
        ],
      },
      {
        heading: "Alerting",
        body: [
          "Page a person for symptoms users feel, such as an error budget burning fast, not for every busy CPU. Each alert should need action and say where to look.",
        ],
      },
    ],
    costs: [
      { op: "A metric series", cost: "a few bytes per sample", note: "per label combination" },
      { op: "A log line per request", cost: "grows with traffic" },
      { op: "Tracing", cost: "usually sampled" },
    ],
    pitfalls: [
      "Labels such as user id that create millions of metric series.",
      "Averaging percentiles from several servers, which is not a percentile.",
      "So many alerts that the important one is ignored.",
    ],
    tryIt:
      "Add a single very slow request and see which numbers move. Then find the slow span in a trace and try running calls in parallel.",
    sources: [
      {
        title: "Google SRE book: monitoring distributed systems",
        url: "https://sre.google/sre-book/monitoring-distributed-systems/",
      },
      {
        title: "OpenTelemetry: traces",
        url: "https://opentelemetry.io/docs/concepts/signals/traces/",
      },
    ],
  },
];
