import { PRIMER } from "./shared";
import type { HldQuestion } from "./types";

const DYNAMO = {
  title: "Dynamo: Amazon's highly available key-value store (paper)",
  url: "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf",
};

export const questions9to12: HldQuestion[] = [
  {
    chapter: 9,
    slug: "cache-fleet-placement",
    title: "Grow a cache fleet safely",
    difficulty: "Medium",
    prompt:
      "**20 cache servers** place keys with `hash % 20`. Adding servers has twice taken the database down. Redesign the placement.",
    functional: ["Find the server for any key.", "Add or remove servers during normal traffic."],
    nonFunctional: ["A membership change must not flood the database.", "Load stays even."],
    estimates: [
      { label: "Moved with modulo, 20 → 21", value: "about 20/21 ≈ 95% of keys miss" },
      { label: "Moved with a ring", value: "about 1/21 ≈ 5%" },
    ],
    api: [
      "`server_for(key)` in the client library.",
      "A membership list every client subscribes to.",
    ],
    design: [
      "Use consistent hashing with around a hundred or more virtual nodes per server.",
      "Publish membership from one source so clients agree.",
      "Add **one server at a time** and let it warm before the next.",
      "For a while, on a miss at the new owner, try the previous owner before the database.",
    ],
    tradeoffs: [
      {
        choice: "Many virtual nodes",
        gain: "Even shares",
        cost: "A larger ring to store and search",
      },
      {
        choice: "Client-side ring",
        gain: "No proxy hop",
        cost: "Every language needs a matching implementation",
      },
    ],
    followUps: [
      {
        q: "A server flaps in and out. What happens?",
        a: "Its keys bounce between owners and may be served stale when it returns. Delay re-adding it, and flush it before it rejoins.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Consistent hashing",
        url: "https://en.wikipedia.org/wiki/Consistent_hashing",
      },
      DYNAMO,
    ],
  },
  {
    chapter: 9,
    slug: "key-value-store",
    title: "Design a key-value store",
    difficulty: "Hard",
    prompt:
      "Design a durable store for **10 TB** of small values at **100,000 operations a second**, which stays writable when machines fail.",
    functional: ["`put`, `get` and `delete` by key."],
    nonFunctional: [
      "Survive two machine failures without losing data.",
      "Grow by adding machines.",
      "Writes succeed during most failures.",
    ],
    estimates: [
      { label: "Stored", value: "10 TB × 3 copies = 30 TB" },
      { label: "Nodes", value: "At 2 TB usable each: 15" },
      { label: "Per node, 80% reads, R = W = 2", value: "(80k×2 + 20k×3) / 15 ≈ 15,000 ops/s" },
    ],
    api: ["`put(key, value)`", "`get(key)` returns the value and its version."],
    design: [
      "Place keys on a consistent-hash ring and copy each to the next three distinct machines, in different racks.",
      "Any node can coordinate. Use `N = 3, W = 2, R = 2`.",
      "Each node appends to a log, keeps a sorted in-memory table and flushes it to immutable files (an **LSM tree**).",
      "If a replica is down, hand the write to a neighbour to deliver later, and repair differences in the background.",
    ],
    tradeoffs: [
      {
        choice: "Leaderless replication",
        gain: "Writable through failures",
        cost: "Concurrent versions to reconcile",
      },
      {
        choice: "LSM storage",
        gain: "Fast writes",
        cost: "Background compaction; reads may check several files",
      },
    ],
    followUps: [
      {
        q: "Is an acknowledged write safe if two machines fail?",
        a: "Not until the third copy has arrived. With `W = 2`, losing both confirming replicas first can lose it. If that is unacceptable, wait for all three and accept that writes fail more often.",
      },
      {
        q: "Two clients update the same key at once. What happens?",
        a: "Both versions can survive. Keep version vectors and let the reader merge, or accept last-write-wins and its lost updates.",
      },
    ],
    sources: [
      DYNAMO,
      {
        title: "Apache Cassandra: Dynamo-style architecture",
        url: "https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html",
      },
    ],
  },
  {
    chapter: 10,
    slug: "shopping-cart",
    title: "Keep a shopping cart available",
    difficulty: "Medium",
    prompt:
      "A shop operates in two regions. Customers must **always be able to add to their cart**, even when the regions cannot talk.",
    functional: ["Add and remove items.", "See the cart from either region."],
    nonFunctional: ["Writes always succeed.", "Items are not silently lost."],
    estimates: [
      { label: "Writes", value: "10M carts × 5 changes a day ≈ 600 /s" },
      { label: "Storage", value: "10M × 4 KB = 40 GB" },
    ],
    api: [
      "`POST /cart/items`",
      "`DELETE /cart/items/{itemId}`",
      "`GET /cart` returns the merged cart.",
    ],
    design: [
      "Accept writes in both regions and replicate asynchronously: availability over consistency.",
      "Store **changes** (add, remove) with unique ids, not just the latest list, so two sides can be merged.",
      "Have removals remember which additions they saw, so a later re-add is not undone.",
      "Check price and stock strongly at checkout, where correctness matters.",
    ],
    tradeoffs: [
      {
        choice: "Merging changes",
        gain: "No lost additions",
        cost: "A removed item can occasionally reappear",
      },
      { choice: "Last write wins", gain: "Very simple", cost: "Silently drops concurrent changes" },
    ],
    followUps: [
      {
        q: "Why not make checkout available in both regions too?",
        a: "Taking payment and reserving the last item need one authority. It is better to fail briefly than to sell the same thing twice.",
      },
    ],
    sources: [
      DYNAMO,
      { title: "Wikipedia: CAP theorem", url: "https://en.wikipedia.org/wiki/CAP_theorem" },
    ],
  },
  {
    chapter: 10,
    slug: "unique-usernames",
    title: "Claim unique usernames worldwide",
    difficulty: "Hard",
    prompt:
      "Users in several regions sign up at once. **No two accounts may ever get the same username.**",
    functional: ["Check whether a name is free.", "Claim it as part of sign-up."],
    nonFunctional: [
      "Never a duplicate, even during a partition.",
      "Availability checks feel instant.",
    ],
    estimates: [
      { label: "Claims", value: "1M sign-ups a day ≈ 12 /s" },
      { label: "Index size", value: "1B names × 50 B = 50 GB" },
    ],
    api: [
      "`GET /usernames/{name}` is a hint and may be stale.",
      "`PUT /usernames/{name}` claims it or returns `409`.",
    ],
    design: [
      "Keep the claim in a **consensus-backed** store: one leader per name range, committed by a majority.",
      "Claim with a single conditional insert on the normalised name, so two requests cannot both win.",
      "Answer availability checks from a local replica and treat them as hints.",
      "During a partition, the minority side refuses new claims. This operation chooses consistency.",
    ],
    tradeoffs: [
      {
        choice: "Majority commit",
        gain: "No duplicates",
        cost: "Cross-region latency, and unavailability on the minority side",
      },
      { choice: "Sharding names by hash", gain: "Spreads leaders", cost: "More groups to operate" },
    ],
    followUps: [
      {
        q: "Can each region own part of the namespace instead?",
        a: "It makes writes local, but the owner is decided by the name, so many users would cross regions anyway, and that region's failure blocks its names.",
      },
    ],
    sources: [
      { title: "Jepsen: consistency models", url: "https://jepsen.io/consistency" },
      PRIMER,
    ],
  },
  {
    chapter: 11,
    slug: "notification-service",
    title: "Design a notification service",
    difficulty: "Medium",
    prompt:
      "Send email, SMS and push messages for other teams: **10 million a day**, with campaigns that enqueue a million at once.",
    functional: [
      "Accept a notification request.",
      "Respect user preferences.",
      "Retry failed sends.",
    ],
    nonFunctional: [
      "Password resets are not delayed by campaigns.",
      "No duplicate messages to users.",
    ],
    estimates: [
      { label: "Average", value: "10M / day ≈ 120 /s" },
      { label: "Campaign burst", value: "1M in a minute ≈ 17,000 /s" },
      { label: "Drain time", value: "At a provider limit of 1,000 /s: about 17 minutes" },
    ],
    api: [
      "`POST /notifications` with an idempotency key returns `202`.",
      "`GET /notifications/{id}` shows its status.",
    ],
    design: [
      "Accept, store and enqueue, then answer at once.",
      "Check the user's **preferences and opt-outs** just before sending, so a change also applies to messages already queued.",
      "Separate **urgent** and **bulk** queues, with workers reserved for urgent ones.",
      "Rate limit sending to what each provider allows.",
      "Record each send by id to avoid duplicates, and move repeated failures to a dead-letter queue.",
    ],
    tradeoffs: [
      {
        choice: "Separate queues per priority and channel",
        gain: "One slow provider does not block others",
        cost: "More queues and workers to manage",
      },
      {
        choice: "At-least-once delivery",
        gain: "Nothing is lost",
        cost: "Deduplication is needed",
      },
    ],
    followUps: [
      {
        q: "Can you guarantee exactly one SMS?",
        a: "Not if the provider times out after sending and offers no idempotency. Use their key if they have one; otherwise choose between a possible duplicate and a possible miss.",
      },
    ],
    sources: [
      {
        title: "Amazon Builders' Library: avoiding insurmountable queue backlogs",
        url: "https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/",
      },
      PRIMER,
    ],
  },
  {
    chapter: 11,
    slug: "job-scheduler",
    title: "Design a job scheduler",
    difficulty: "Hard",
    prompt:
      "Run **10 million scheduled jobs a day**, one-off and recurring, with many piling up on the hour.",
    functional: [
      "Schedule, cancel and list jobs.",
      "Run each at or shortly after its time.",
      "Retry failures.",
    ],
    nonFunctional: ["No job is skipped.", "A crashed worker's job is picked up again."],
    estimates: [
      { label: "Average", value: "≈ 120 jobs/s" },
      { label: "On the hour", value: "500,000 due together" },
    ],
    api: ["`POST /jobs` with `{ runAt | cron, payload }`", "`DELETE /jobs/{id}`"],
    design: [
      "Store jobs partitioned by due minute and indexed by time.",
      "Several schedulers **claim** due rows with a lease and push them to a queue.",
      "Workers extend the lease while running; if it lapses, the job runs again.",
      "Make jobs idempotent, and compute the next run of a recurring job when the current one is claimed.",
      "Workers check a job is not cancelled before running it, and retry failures with backoff up to a limit.",
    ],
    tradeoffs: [
      { choice: "Leases", gain: "Crashed work is recovered", cost: "A slow job can run twice" },
      {
        choice: "Polling the table",
        gain: "Simple and durable",
        cost: "Precision limited by the polling interval",
      },
    ],
    followUps: [
      {
        q: "How do you handle the top-of-hour spike?",
        a: "Pre-load the next few minutes into the queue with delays, scale workers ahead of time, and add jitter to jobs that do not need the exact second.",
      },
    ],
    sources: [
      {
        title: "Amazon SQS: visibility timeout",
        url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html",
      },
      PRIMER,
    ],
  },
  {
    chapter: 12,
    slug: "login-protection",
    title: "Stop password guessing",
    difficulty: "Easy",
    prompt:
      "A login endpoint takes **5 million attempts a day** and is being attacked with leaked passwords from many addresses.",
    functional: ["Limit failed attempts.", "Let real users in."],
    nonFunctional: ["An attacker cannot lock everyone else out.", "Adds little latency."],
    estimates: [{ label: "Attempts", value: "5M / day ≈ 60 /s, far higher during an attack" }],
    api: ["`POST /login` returns `429` with `Retry-After` when limited."],
    design: [
      "Count failures **per account** and **per address** separately, since an attacker varies one or the other.",
      "Slow down progressively and ask for a second factor or a challenge instead of locking the account outright.",
      "Keep a coarse limit at the edge to absorb floods.",
      "Return the same message for an unknown user and a wrong password.",
    ],
    tradeoffs: [
      { choice: "Hard lockout", gain: "Stops guessing", cost: "Attackers can lock out real users" },
      { choice: "Challenges", gain: "Keeps users in", cost: "Friction, and some bots solve them" },
    ],
    followUps: [
      {
        q: "The attacker tries one password on millions of accounts. What catches it?",
        a: "Per-account limits do not. Watch the global failure rate and address or network reputation, and reject known leaked passwords.",
      },
    ],
    sources: [
      {
        title: "OWASP: authentication cheat sheet",
        url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html",
      },
      { title: "RFC 6585: status code 429", url: "https://www.rfc-editor.org/rfc/rfc6585" },
    ],
  },
  {
    chapter: 12,
    slug: "api-rate-limiter",
    title: "Design a distributed rate limiter",
    difficulty: "Medium",
    prompt:
      "Limit each of **10 million API keys** across a fleet of gateways handling **1 million requests a second**.",
    functional: ["Allow or reject each request.", "Different limits per plan and endpoint."],
    nonFunctional: [
      "Adds about a millisecond.",
      "Limits hold across all gateways.",
      "A limiter outage does not take the API down.",
    ],
    estimates: [
      { label: "State", value: "10M keys × 100 B = 1 GB" },
      { label: "Store load", value: "1M checks/s; at about 100k/s per shard, 10+ shards" },
    ],
    api: ["`allow(key, cost) → { allowed, remaining, retryAfter }`"],
    design: [
      "Token bucket per key in a sharded in-memory store, updated by one atomic script.",
      "Cache rules in each gateway.",
      "For very hot keys, let gateways take tokens in small batches.",
      "If the store is unreachable, **fail open** with a rough local limit.",
    ],
    tradeoffs: [
      { choice: "Central counters", gain: "Accurate limits", cost: "A network call per request" },
      {
        choice: "Local batches",
        gain: "Far less load on the store",
        cost: "Limits can be exceeded slightly",
      },
    ],
    followUps: [
      {
        q: "How would you limit across regions?",
        a: "Give each region a share of the limit and rebalance periodically. A single global counter would add a cross-region round trip to every request.",
      },
    ],
    sources: [
      {
        title: "Stripe: scaling your API with rate limiters",
        url: "https://stripe.com/blog/rate-limiters",
      },
      { title: "Wikipedia: Token bucket", url: "https://en.wikipedia.org/wiki/Token_bucket" },
    ],
  },
];
