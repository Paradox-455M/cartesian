import { PRIMER } from "./shared";
import type { HldQuestion } from "./types";

type Source = { title: string; url: string };
const rows = (...pairs: [string, string][]) => pairs.map(([label, value]) => ({ label, value }));
const trade = (...list: [string, string, string][]) =>
  list.map(([choice, gain, cost]) => ({ choice, gain, cost }));
const src = (title: string, url: string): Source => ({ title, url });

const SAGA = src("microservices.io: saga", "https://microservices.io/patterns/data/saga.html");
const OUTBOX = src(
  "microservices.io: transactional outbox",
  "https://microservices.io/patterns/data/transactional-outbox.html",
);
const RAFT = src("The Raft consensus algorithm", "https://raft.github.io/");
const MONITORING = src(
  "Google SRE book: monitoring distributed systems",
  "https://sre.google/sre-book/monitoring-distributed-systems/",
);
const CASCADE = src(
  "Google SRE book: addressing cascading failures",
  "https://sre.google/sre-book/addressing-cascading-failures/",
);

export const questions13to20: HldQuestion[] = [
  {
    chapter: 13,
    slug: "order-numbers",
    title: "Issue public order numbers",
    difficulty: "Easy",
    prompt:
      "A shop needs a short order number for **1 million orders a day**, read out over the phone. Competitors must not learn the sales volume from it.",
    functional: ["A unique number for each order.", "Easy to read and type."],
    nonFunctional: [
      "Not guessable from the previous one.",
      "No single point of failure at checkout.",
    ],
    estimates: rows(
      ["Rate", "≈ 12 /s"],
      ["Ten years", "≈ 3.7 billion numbers"],
      ["Space", "32⁸ ≈ 1.1 trillion with 8 characters"],
    ),
    api: ["`POST /orders` returns `orderNumber`."],
    design: [
      "Servers reserve blocks of sequence numbers and serve them from memory.",
      "Pass each number through a **reversible scramble** (a small keyed permutation), so consecutive orders look unrelated but never collide.",
      "Encode with an alphabet that omits look-alike characters such as `0` and `O`.",
      "Keep a separate internal primary key; the public number has a unique index.",
    ],
    tradeoffs: trade(
      ["Scrambled sequence", "Unique without checks", "The key must be kept and never changed"],
      ["Random codes", "Very simple", "Needs a uniqueness check and retry"],
    ),
    followUps: [
      {
        q: "Is the scramble enough to protect an order page?",
        a: "No. Always check that the viewer is allowed to see the order. An unguessable number is not access control.",
      },
    ],
    sources: [src("RFC 9562: UUIDs", "https://www.rfc-editor.org/rfc/rfc9562"), PRIMER],
  },
  {
    chapter: 13,
    slug: "distributed-id-service",
    title: "Design a unique id generator",
    difficulty: "Medium",
    prompt:
      "Many services need 64-bit ids that are unique and roughly time ordered, **100,000 a second** in total.",
    functional: ["Return a new id on request."],
    nonFunctional: [
      "Unique even across restarts.",
      "Sub-millisecond.",
      "Keeps working if one node fails.",
    ],
    estimates: rows(
      ["Rate", "100,000 /s"],
      ["One node, 12 sequence bits", "up to ≈ 4M /s"],
      ["41-bit timestamp", "≈ 69 years from a chosen start"],
    ),
    api: ["A library call, `nextId()`, or `GET /ids?count=n`."],
    design: [
      "Layout: 41 bits of milliseconds, 10 bits of machine id, 12 bits of sequence.",
      "Each generator leases its machine id from a coordination service at start-up.",
      "Embed it as a library where possible, avoiding a network call.",
      "If the clock moves backwards, wait for small jumps and stop for large ones.",
    ],
    tradeoffs: trade(
      ["Time-based ids", "Sortable, no central counter", "Depends on clock health"],
      [
        "Library rather than service",
        "No hop, no extra tier",
        "Every language needs a correct implementation",
      ],
    ),
    followUps: [
      {
        q: "Can clients rely on these for ordering messages?",
        a: "Only approximately. Clocks differ between machines. For strict order within a chat, assign a per-conversation sequence number.",
      },
    ],
    sources: [src("Wikipedia: Snowflake ID", "https://en.wikipedia.org/wiki/Snowflake_ID"), PRIMER],
  },
  {
    chapter: 14,
    slug: "file-sync",
    title: "Design file sync and sharing",
    difficulty: "Medium",
    prompt:
      "**10 million users** keep 10 GB each and sync it across devices. Most edits change a small part of a file.",
    functional: ["Upload and download files.", "Sync changes to other devices.", "Share a folder."],
    nonFunctional: ["No lost files.", "Do not resend unchanged data."],
    estimates: rows(
      ["Stored", "10M × 10 GB = 100 PB before redundancy"],
      ["With 1.5× erasure coding", "150 PB, against 300 PB with 3 copies"],
    ),
    api: [
      "`POST /files/{id}/versions` with a list of chunk hashes; the reply names the missing ones.",
      "`GET /changes?since=<cursor>`",
    ],
    design: [
      "Split files into chunks named by the **hash of their content**; upload only chunks the store lacks.",
      "A file version is a list of chunk hashes in the metadata database.",
      "Devices are notified of changes and fetch from their last cursor.",
      "When two devices edit offline, keep both versions rather than guess.",
      "A shared folder has a member list; check it on every metadata request and before issuing a chunk link.",
    ],
    tradeoffs: trade(
      ["Small chunks", "Less resent after an edit", "More metadata and requests"],
      ["De-duplication across users", "Saves space", "Can reveal that someone else holds a file"],
    ),
    followUps: [
      {
        q: "When is a chunk safe to delete?",
        a: "When no retained version refers to it. Count references or sweep periodically, with a delay so an upload in progress is not collected.",
      },
    ],
    sources: [
      src(
        "Amazon S3: multipart upload",
        "https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html",
      ),
      PRIMER,
    ],
  },
  {
    chapter: 14,
    slug: "object-store",
    title: "Design an object store",
    difficulty: "Hard",
    prompt:
      "Build storage for **billions of files** from 1 KB to 5 GB that practically never loses one.",
    functional: ["Put, get, delete and list by key."],
    nonFunctional: ["Extremely durable.", "Survives a whole rack failing.", "Cheap per byte."],
    estimates: rows(
      ["Metadata", "1B objects × 1 KB = 1 TB"],
      ["Raw data", "1B × 1 MB average = 1 PB, 1.5 PB at 4+2"],
    ),
    api: ["`PUT /{bucket}/{key}`", "`GET /{bucket}/{key}` with range support"],
    design: [
      "Separate metadata (sharded by key) from the bytes.",
      "Spread erasure-coded pieces across racks or zones.",
      "Pack tiny objects together into larger files to avoid per-file overhead.",
      "Verify checksums in the background and rebuild lost pieces quickly, since the risk window is the rebuild time.",
    ],
    tradeoffs: trade(
      ["Erasure coding", "Half the space of 3 copies", "Slower small reads and rebuilds"],
      ["Copies for new data, code later", "Fast when data is hot", "A conversion pipeline to run"],
    ),
    followUps: [
      {
        q: "How do you make a write visible atomically?",
        a: "Write all the pieces first and commit the metadata entry last. Readers only see objects that have metadata; orphaned pieces are cleaned up later.",
      },
    ],
    sources: [src("Wikipedia: Erasure code", "https://en.wikipedia.org/wiki/Erasure_code"), PRIMER],
  },
  {
    chapter: 15,
    slug: "typeahead",
    title: "Design search suggestions",
    difficulty: "Medium",
    prompt: "Suggest completions as people type, for **5 billion searches a day**.",
    functional: ["Return the top suggestions for a prefix.", "Reflect trending queries."],
    nonFunctional: ["Answer within about 100 ms.", "Never suggest offensive or private text."],
    estimates: rows(
      ["Searches", "≈ 58,000 /s"],
      ["Suggestion requests", "≈ 6 per search ≈ 350,000 /s"],
    ),
    api: ["`GET /suggest?q=<prefix>` returns up to 10 strings."],
    design: [
      "Precompute the **top results for each prefix** in a trie or key-value table held in memory.",
      "Rebuild it from query logs offline; add a small fast pipeline for trends.",
      "Partition by prefix and replicate heavily.",
      "Debounce in the client and cache popular prefixes at the edge.",
    ],
    tradeoffs: trade(
      ["Precomputed answers", "Very fast reads", "Slow to reflect new queries"],
      ["Client debouncing", "Far fewer requests", "Suggestions appear slightly later"],
    ),
    followUps: [
      {
        q: "How would you personalise it?",
        a: "Blend the global list with the user's recent searches, stored per user or on the device, at request time.",
      },
    ],
    sources: [src("Wikipedia: Trie", "https://en.wikipedia.org/wiki/Trie"), PRIMER],
  },
  {
    chapter: 15,
    slug: "product-search",
    title: "Search a product catalogue",
    difficulty: "Medium",
    prompt:
      "Offer search with filters and sorting over **100 million products** that change price and stock constantly.",
    functional: ["Full-text search with filters.", "Sort by relevance or price."],
    nonFunctional: ["Changes visible within a minute.", "Fast even if part of the index is down."],
    estimates: rows(
      ["Index source", "100M × 2 KB = 200 GB of text"],
      ["Shards", "At 20–50 GB each: 4 to 10, replicated"],
    ),
    api: ["`GET /search?q=&category=&sort=&after=`"],
    design: [
      "The database stays the source of truth; a change stream feeds the search index.",
      "Shard by product id; queries scatter to all shards and merge.",
      "Keep fast-changing fields, such as stock, updatable without reindexing the text, or check them at display time.",
      "Set shard timeouts and return partial results rather than none.",
    ],
    tradeoffs: trade(
      ["Separate search index", "Rich, fast queries", "A delay and a pipeline to keep in step"],
      ["Partial results", "Stays responsive", "Some products briefly missing"],
    ),
    followUps: [
      {
        q: "How do you change the index mapping without downtime?",
        a: "Build a new index alongside, backfill it while applying live changes, then switch an alias once it matches.",
      },
    ],
    sources: [
      src("Wikipedia: Inverted index", "https://en.wikipedia.org/wiki/Inverted_index"),
      src("The Tail at Scale (paper)", "https://research.google/pubs/the-tail-at-scale/"),
    ],
  },
  {
    chapter: 16,
    slug: "live-comments",
    title: "Stream live comments",
    difficulty: "Medium",
    prompt: "A live event has **1 million viewers** and 1,000 comments a second.",
    functional: ["Post a comment.", "See new comments within a couple of seconds."],
    nonFunctional: [
      "Survive the audience arriving at once.",
      "Losing a few comments on screen is acceptable.",
    ],
    estimates: rows(
      ["Naive deliveries", "1,000 × 1M = 1 billion messages/s"],
      ["Sampled to 5 /s per viewer", "5M messages/s"],
      ["Gateways", "At 50,000 connections each: 20"],
    ),
    api: ["`POST /events/{id}/comments`", "A server-sent event stream per viewer."],
    design: [
      "Nobody can read 1,000 comments a second: **sample** before fanning out.",
      "Publish each chosen comment once; every gateway copies it to its own connections.",
      "Batch updates a few times a second.",
      "Show authors their own comment immediately, whether or not it is sampled.",
    ],
    tradeoffs: trade(
      ["Sampling", "Makes delivery possible", "Viewers see different subsets"],
      ["Server-sent events", "Simple one-way stream", "Posting needs a separate request"],
    ),
    followUps: [
      {
        q: "A gateway restarts and 50,000 viewers reconnect. What prevents a storm?",
        a: "Clients wait a random delay with backoff, and gateways limit how fast they accept new connections.",
      },
    ],
    sources: [
      src(
        "MDN: server-sent events",
        "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events",
      ),
      PRIMER,
    ],
  },
  {
    chapter: 16,
    slug: "chat-service",
    title: "Design one-to-one and group chat",
    difficulty: "Hard",
    prompt:
      "Build messaging with **10 million people connected** at once, with delivery and read receipts.",
    functional: [
      "Send and receive messages.",
      "Groups of up to a few hundred.",
      "Sync across a user's devices.",
    ],
    nonFunctional: ["No lost messages.", "Ordered within a conversation.", "Low latency."],
    estimates: rows(
      ["Gateways", "At 100,000 connections each: 100"],
      ["Messages", "40 per user per day ≈ 4,600 /s average"],
    ),
    api: ["A WebSocket with `send`, `ack` and `sync(after)` messages."],
    design: [
      "Persist each message with a per-conversation sequence number **before** acknowledging it.",
      "Deliver to connected devices through their gateway; otherwise send a mobile push.",
      "Each device remembers its last sequence and syncs the gap on reconnect.",
      "Client-generated message ids make retries harmless.",
      "Devices report **delivered** and **read** up to a sequence number; store that per member and forward it to the sender.",
    ],
    tradeoffs: trade(
      ["Store then deliver", "Nothing lost", "A write on the path of every message"],
      ["One copy per conversation", "Cheap for groups", "Unread state is tracked separately"],
    ),
    followUps: [
      {
        q: "How does end-to-end encryption change this?",
        a: "The server stores and routes only ciphertext, so server-side search and moderation of content are no longer possible, and key management across devices becomes the hard part.",
      },
    ],
    sources: [
      src("RFC 6455: the WebSocket protocol", "https://www.rfc-editor.org/rfc/rfc6455"),
      PRIMER,
    ],
  },
  {
    chapter: 17,
    slug: "single-scheduler-leader",
    title: "Run exactly one nightly job",
    difficulty: "Medium",
    prompt:
      "Three copies of a service run for availability, but a billing job must be run by **only one** of them.",
    functional: ["Pick one instance to run the job.", "Take over if it dies."],
    nonFunctional: ["Customers are never billed twice."],
    estimates: rows(["Job length", "20 minutes"], ["Lease", "30 s, renewed every 10 s"]),
    api: ["`acquire(lease)`, `renew()`, `release()` on a coordination service."],
    design: [
      "Instances campaign for a **leased** key; the holder renews it.",
      "The holder stops work if it cannot renew.",
      "Writes carry the lease's fencing token or check it in the same transaction.",
      "Make each charge idempotent by `(customer, billing period)`, which protects you even if leadership fails.",
    ],
    tradeoffs: trade(
      ["Short lease", "Fast takeover", "False takeovers during pauses"],
      ["Idempotent charges", "Safe regardless of the lock", "A unique key and extra lookups"],
    ),
    followUps: [
      {
        q: "Do you even need a lock?",
        a: "If every charge is idempotent, several runners only waste work. A unique constraint may be simpler than a lock service.",
      },
    ],
    sources: [
      src(
        "Martin Kleppmann: how to do distributed locking",
        "https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html",
      ),
      RAFT,
    ],
  },
  {
    chapter: 17,
    slug: "configuration-store",
    title: "Design a configuration store",
    difficulty: "Hard",
    prompt:
      "Thousands of servers read feature flags and settings. Changes must reach them in seconds and **never be half applied**.",
    functional: ["Set and read keys.", "Watch for changes.", "Roll back."],
    nonFunctional: ["Consistent across readers.", "Servers keep running if the store is down."],
    estimates: rows(
      ["Data", "Megabytes"],
      ["Readers", "10,000 servers watching"],
      ["Writes", "A few per minute"],
    ),
    api: ["`PUT /keys/{k}` with an expected version.", "`watch(prefix, fromVersion)`"],
    design: [
      "A small consensus group holds the data and gives every change a version.",
      "Clients keep a local copy and **watch** from the last version they saw.",
      "If the store is unreachable, keep using the last good copy, also saved on disk.",
      "Validate changes and roll them out to a few servers first.",
    ],
    tradeoffs: trade(
      ["Consensus storage", "No conflicting values", "Limited write rate"],
      ["Cached on each server", "Survives outages", "Briefly different settings across the fleet"],
    ),
    followUps: [
      {
        q: "A bad flag crashes every server. What should have prevented it?",
        a: "Staged rollout with health checks and automatic revert. Configuration changes deserve the same care as code.",
      },
    ],
    sources: [
      RAFT,
      src("Apache ZooKeeper: recipes", "https://zookeeper.apache.org/doc/r3.9.3/recipes.html"),
    ],
  },
  {
    chapter: 18,
    slug: "food-order-checkout",
    title: "Design checkout for food delivery",
    difficulty: "Medium",
    prompt:
      "An order must charge the customer, be accepted by the restaurant and be assigned a driver. **Each can fail.**",
    functional: ["Place an order.", "Show its progress.", "Cancel and refund."],
    nonFunctional: [
      "Never charge for an order that will not arrive.",
      "A service restart loses nothing.",
    ],
    estimates: rows(["Orders", "1M a day ≈ 12 /s, about 100 /s at dinner"]),
    api: ["`POST /orders` with an idempotency key returns `202`.", "`GET /orders/{id}`"],
    design: [
      "Model the order as a **state machine** persisted by one coordinator.",
      "Authorise the card first and capture only when the restaurant accepts.",
      "Each step is idempotent and has a timeout and a compensation.",
      "Communicate through events published with an outbox.",
    ],
    tradeoffs: trade(
      [
        "Orchestrated saga",
        "The flow is visible in one place",
        "The coordinator knows every service",
      ],
      ["Authorise then capture", "Easy to cancel", "Two calls to the payment provider"],
    ),
    followUps: [
      {
        q: "The payment call times out. What is the order's state?",
        a: "Unknown. Query the provider by the idempotency key before retrying or cancelling; never assume failure.",
      },
    ],
    sources: [SAGA, OUTBOX],
  },
  {
    chapter: 18,
    slug: "money-ledger",
    title: "Design a wallet ledger",
    difficulty: "Hard",
    prompt:
      "Users hold balances and send money to each other. **Money must never be created or destroyed.**",
    functional: ["Transfer between wallets.", "Show balance and history."],
    nonFunctional: ["Exactly-once effect.", "Fully auditable."],
    estimates: rows(
      ["Transfers", "10M a day ≈ 120 /s"],
      ["Entries", "2 per transfer, ≈ 7 billion a year"],
    ),
    api: ["`POST /transfers` with an idempotency key."],
    design: [
      "Use **double entry**: append a debit and a credit that sum to zero, and never edit them.",
      "Both entries and the balance update happen in one database transaction, so keep a transfer's wallets on one shard if possible.",
      "A unique idempotency key stops repeats.",
      "Debit with a **conditional update** (only if the balance covers it) or a row lock. A transaction alone can let two transfers spend the same money.",
      "Reconcile balances against entries continuously and alert on any difference.",
    ],
    tradeoffs: trade(
      ["One strongly consistent database", "Simple and correct", "Scaling needs careful sharding"],
      ["Cross-shard saga", "Scales further", "Money is visibly in transit between steps"],
    ),
    followUps: [
      {
        q: "One merchant receives thousands of payments a second. What happens?",
        a: "Its balance row becomes a bottleneck. Append entries without updating it each time, or split it into several sub-balances that are summed.",
      },
    ],
    sources: [
      SAGA,
      src(
        "PostgreSQL: transaction isolation",
        "https://www.postgresql.org/docs/current/transaction-iso.html",
      ),
    ],
  },
  {
    chapter: 19,
    slug: "flaky-payment-provider",
    title: "Survive a flaky payment provider",
    difficulty: "Medium",
    prompt:
      "Your checkout calls a provider that is **slow or failing several times a month**, and your servers run out of workers when it does.",
    functional: ["Take payments.", "Tell the customer the truth about their order."],
    nonFunctional: ["The rest of the site stays up.", "No double charges."],
    estimates: rows(
      ["Load", "200 payments/s"],
      ["Normal latency", "0.3 s → 60 workers busy"],
      ["Provider at 30 s", "6,000 workers needed without limits"],
    ),
    api: ["`POST /checkout` may answer `202 pending`."],
    design: [
      "Set a short timeout and give payments their **own limited pool**.",
      "Open a circuit breaker when errors rise.",
      "While open, accept the order as pending and complete it from a queue, which holds a payment token and never card details. This needs tokenising that does not depend on the failing provider's charge API.",
      "Retry with the same idempotency key; confirm unknown outcomes by asking the provider.",
    ],
    tradeoffs: trade(
      ["Pending orders", "Sales continue", "Some later fail and must be explained"],
      [
        "Second provider",
        "Survives an outage",
        "More integration, and unknown charges must not be retried there",
      ],
    ),
    followUps: [
      {
        q: "When is it safe to try the backup provider?",
        a: "Only when the first one definitely did not charge. After a timeout you do not know, so resolve that first.",
      },
    ],
    sources: [
      CASCADE,
      src("Martin Fowler: circuit breaker", "https://martinfowler.com/bliki/CircuitBreaker.html"),
    ],
  },
  {
    chapter: 19,
    slug: "overload-protection",
    title: "Stay up during a traffic spike",
    difficulty: "Hard",
    prompt:
      "A news story sends **10 times normal traffic** in two minutes. Autoscaling takes five.",
    functional: ["Keep the important pages working."],
    nonFunctional: ["Degrade in a planned way.", "Recover without manual restarts."],
    estimates: rows(
      ["Capacity", "Sized for 2× normal"],
      ["Spike", "10× normal, so 4 of every 5 requests must be served cheaply or refused"],
    ),
    api: ["Refusals return `503` with `Retry-After`."],
    design: [
      "Serve anonymous pages from the CDN, even slightly stale.",
      "**Shed load early** at the gateway, lowest priority first.",
      "Bound every queue and drop requests whose callers have given up.",
      "Switch off expensive features with flags, and limit retries.",
    ],
    tradeoffs: trade(
      ["Load shedding", "Those admitted are served well", "Some users are refused"],
      ["Spare capacity", "Absorbs sudden spikes", "Paid for while idle"],
    ),
    followUps: [
      {
        q: "Why can the system stay down after the spike ends?",
        a: "Retries and cold caches keep load high. Reduce admitted traffic, warm caches, then raise the limit gradually.",
      },
    ],
    sources: [
      CASCADE,
      src("Google SRE book: handling overload", "https://sre.google/sre-book/handling-overload/"),
    ],
  },
  {
    chapter: 20,
    slug: "metrics-system",
    title: "Design a metrics system",
    difficulty: "Medium",
    prompt:
      "Collect **500 metrics from each of 10,000 hosts** every 10 seconds, with dashboards and alerts.",
    functional: ["Ingest, store and query time series.", "Alert on rules."],
    nonFunctional: ["Stays up when what it monitors is down.", "Recent data queries quickly."],
    estimates: rows(["Ingest", "500,000 points/s"], ["At ≈ 2 bytes compressed", "≈ 86 GB a day"]),
    api: ["Hosts push batches or are scraped.", "`GET /query?expr=&range=`"],
    design: [
      "Partition series by a hash of name and labels.",
      "Buffer recent points in memory and write compressed blocks.",
      "**Downsample** older data and keep it in cheap storage.",
      "Limit label cardinality, and monitor the monitoring from outside.",
    ],
    tradeoffs: trade(
      ["Downsampling", "Cheap long history", "Old spikes are smoothed away"],
      ["Pull-based scraping", "A missing target is obvious", "Harder for short-lived jobs"],
    ),
    followUps: [
      {
        q: "Someone adds a user id label. What happens?",
        a: "Series multiply into millions and memory runs out. Enforce per-metric limits and put that detail in logs or traces instead.",
      },
    ],
    sources: [MONITORING, PRIMER],
  },
  {
    chapter: 20,
    slug: "actionable-alerting",
    title: "Fix a noisy on-call rotation",
    difficulty: "Easy",
    prompt:
      "Engineers receive **50 pages a night**, mostly about CPU and disk, and still learn of outages from customers.",
    functional: ["Page when users are affected.", "Help the responder find the cause."],
    nonFunctional: ["Few, urgent, actionable pages."],
    estimates: rows(
      ["Objective", "99.9% success ≈ 43 minutes of failure a month"],
      ["Fast burn", "14.4× the budget rate for 1 hour uses 2% of the month's budget"],
    ),
    api: ["Alert rules on error rate and latency per user journey."],
    design: [
      "Define success and latency objectives for the journeys users care about.",
      "Page on **error-budget burn rate**: fast burn pages, slow burn opens a ticket.",
      "Turn CPU and disk alerts into dashboards, unless they predict imminent failure.",
      "Link each alert to a runbook and a dashboard, and review noisy ones weekly.",
    ],
    tradeoffs: trade(
      [
        "Symptom-based paging",
        "Pages mean real impact",
        "Causes must be found during the incident",
      ],
      ["Longer alert windows", "Fewer false alarms", "Slower detection"],
    ),
    followUps: [
      {
        q: "Is 100% a good objective?",
        a: "No. It leaves no room for change and costs far more than users can notice. Choose what users need and spend the rest on shipping.",
      },
    ],
    sources: [
      MONITORING,
      src("Google SRE workbook: alerting on SLOs", "https://sre.google/workbook/alerting-on-slos/"),
    ],
  },
];
