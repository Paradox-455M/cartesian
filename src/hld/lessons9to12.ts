import type { Lesson } from "../content/lessonTypes";

export const lessons9to12: Lesson[] = [
  {
    n: 9,
    intro:
      "Spreading keys with `hash % N` works until `N` changes, and then nearly everything moves. **Consistent hashing** moves only the keys that belong to the server that joined or left.",
    sections: [
      {
        heading: "The ring",
        body: [
          "Hash both servers and keys onto a circle. A key belongs to the first server found clockwise from it. A new server takes over part of one neighbour's arc; a removed one hands its arc to the next.",
        ],
      },
      {
        heading: "Virtual nodes",
        body: [
          "With one point per server, arc lengths vary widely, and a departing server dumps its whole load on one neighbour.",
          "Placing many points for each server evens out the shares and spreads a failed server's keys across the others. A bigger machine can be given more points.",
        ],
      },
      {
        heading: "Alternatives",
        body: ["Other schemes solve the same problem:"],
        bullets: [
          "**Rendezvous hashing**: score every server for a key and take the highest.",
          "**Fixed buckets**: hash into many buckets and keep a table of which server holds each.",
        ],
      },
    ],
    costs: [
      { op: "Keys moved when adding one of N+1 servers", cost: "≈ 1/(N+1)" },
      { op: "Lookup on a sorted ring", cost: "O(log V)", note: "V points" },
      { op: "Rendezvous lookup", cost: "O(N)" },
    ],
    pitfalls: [
      "Expecting it to fix a single very popular key. All its traffic still lands on one server.",
      "Clients holding different views of the membership and writing the same key to different places.",
      "Too few virtual nodes, leaving one server far busier than the rest.",
    ],
    tryIt:
      "Add a server to the ring and compare the keys moved with what `hash % N` would move. Then raise the points per server and watch the shares converge.",
    sources: [
      {
        title: "Wikipedia: Consistent hashing",
        url: "https://en.wikipedia.org/wiki/Consistent_hashing",
      },
      {
        title: "Dynamo: Amazon's highly available key-value store (paper)",
        url: "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf",
      },
    ],
  },
  {
    n: 10,
    intro:
      "Copies of data on different machines can lose contact. The **CAP theorem** says that during such a partition a system cannot both answer every request and behave as if there were one copy.",
    sections: [
      {
        heading: "What the letters mean",
        body: ["The choice only arises while the network is split:"],
        bullets: [
          "**Consistency**: every read sees the latest completed write.",
          "**Availability**: every request to a working node gets an answer.",
          "**Partition tolerance**: the system keeps working when messages are lost. Networks do fail, so this is not optional.",
        ],
      },
      {
        heading: "Consistency is a scale",
        body: [
          "**Linearizable** systems behave like one copy. **Causal** consistency keeps cause before effect. **Read-your-writes** and **monotonic reads** are promises to one user. **Eventual** consistency only promises that copies converge.",
          "Even with a healthy network, stronger consistency costs latency, because nodes must coordinate before answering.",
        ],
      },
      {
        heading: "Quorums and conflicts",
        body: [
          "Writing to `W` replicas and reading from `R` of `N` makes the sets overlap when `W + R > N`. That helps, but does not by itself give linearizability.",
          "If both sides of a split accept writes, something must merge them: last write wins (which discards data), application rules, or data types designed to merge.",
        ],
      },
      {
        heading: "Editing the same thing at once",
        body: [
          "When several people change one document, discarding all but the last change is not acceptable. Two families of technique keep every edit:",
        ],
        bullets: [
          "**Operational transformation (OT)**: each edit is adjusted against the edits it did not know about, so an insert lands where its author meant. It is usually run with a central server that fixes the order.",
          "**CRDTs**: data types whose changes can be merged in any order, any number of times, and still converge. They suit offline and peer-to-peer use, at the cost of extra metadata such as markers for deleted items.",
        ],
      },
    ],
    costs: [
      { op: "Failures tolerated by a majority quorum of N", cost: "⌊(N−1)/2⌋" },
      { op: "Strong write across continents", cost: "≥ 1 round trip between regions" },
      { op: "Local eventual write", cost: "≈ a few ms" },
    ],
    pitfalls: [
      "Labelling a whole product CP or AP. The choice is often made per operation.",
      "Using wall-clock timestamps to order writes from different machines.",
      "Assuming quorum settings alone prevent every stale read.",
    ],
    tryIt:
      "Split the network in both modes. Then set N = 3 and raise W and R until the read can no longer be stale.",
    sources: [
      { title: "Wikipedia: CAP theorem", url: "https://en.wikipedia.org/wiki/CAP_theorem" },
      { title: "Jepsen: consistency models", url: "https://jepsen.io/consistency" },
      { title: "CRDT resources", url: "https://crdt.tech/" },
      {
        title: "Wikipedia: Operational transformation",
        url: "https://en.wikipedia.org/wiki/Operational_transformation",
      },
    ],
  },
  {
    n: 11,
    intro:
      "A **message queue** lets one part of a system hand work to another without waiting. It absorbs bursts and survives a slow or restarting consumer, at the price of results arriving later.",
    sections: [
      {
        heading: "Queue or log",
        body: ["Two shapes are common:"],
        bullets: [
          "A **work queue** gives each message to one consumer and deletes it once acknowledged.",
          "A **log** keeps messages in order for a retention period, and each consumer group tracks its own position, so data can be replayed.",
          "**Publish/subscribe** delivers each event to every interested subscriber.",
        ],
      },
      {
        heading: "Delivery guarantees",
        body: [
          "Acknowledging before the work risks losing messages (**at most once**). Acknowledging after it risks repeats (**at least once**).",
          "Most systems choose at least once and make the consumer **idempotent**, for example by recording processed ids in the same transaction as the effect.",
        ],
      },
      {
        heading: "Backlogs and poison",
        body: [
          "A queue only smooths bursts. If arrivals stay above processing, the backlog grows without end, so watch its age and apply backpressure.",
          "A message that always fails should move to a **dead-letter queue** after a few attempts instead of blocking the rest.",
        ],
      },
      {
        heading: "Processing a stream",
        body: ["Counting or aggregating events as they arrive needs a notion of time windows:"],
        bullets: [
          "**Tumbling** windows do not overlap, **sliding** windows do, and **session** windows close after a gap in activity.",
          "**Event time** is when something happened; **processing time** is when you saw it. Phones that were offline make these differ.",
          "A **watermark** states that events before a time are believed to have arrived, so a window can be closed. Later events are dropped, sent aside or used to correct the result.",
        ],
      },
    ],
    costs: [
      { op: "Backlog growth rate", cost: "arrivals − processed" },
      { op: "Time to drain", cost: "backlog ÷ spare capacity" },
      { op: "Ordering", cost: "per partition or key only" },
    ],
    pitfalls: [
      "Saving to the database and publishing separately, so one can happen without the other. An outbox table solves this.",
      "Assuming global ordering across many partitions and consumers.",
      "Unbounded queues that hide an overload until messages are hours old.",
    ],
    tryIt:
      "Send a burst with too few workers and watch the queue reject. Then crash the consumer with each acknowledgement order.",
    sources: [
      {
        title: "Amazon Builders' Library: avoiding insurmountable queue backlogs",
        url: "https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/",
      },
      {
        title: "Amazon SQS: at-least-once delivery",
        url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html",
      },
      {
        title: "Apache Flink: event time and watermarks",
        url: "https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/",
      },
      {
        title: "Apache Flink: windows",
        url: "https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/",
      },
      {
        title: "Transactional outbox pattern",
        url: "https://microservices.io/patterns/data/transactional-outbox.html",
      },
    ],
  },
  {
    n: 12,
    intro:
      "A **rate limiter** caps how often a caller may act. It protects a service from abuse and accidents, and keeps one noisy client from spoiling things for everyone.",
    sections: [
      {
        heading: "Algorithms",
        body: ["Each trades accuracy against memory:"],
        bullets: [
          "**Fixed window**: one counter per period. Cheap, but allows a double burst at the boundary.",
          "**Sliding log**: store every timestamp. Exact, but memory grows with the limit.",
          "**Sliding window counter**: weight the previous window's count. A good approximation.",
          "**Token bucket**: refill at a steady rate, allow bursts up to the bucket size.",
        ],
      },
      {
        heading: "Where to put it",
        body: [
          "At the edge or API gateway for coarse protection, and inside services for limits that need business context.",
          "With many servers, counters live in a shared store and must be updated **atomically**, or two requests can both take the last slot.",
        ],
      },
      {
        heading: "Telling the caller",
        body: [
          "Reply `429 Too Many Requests` with `Retry-After`. Decide in advance what happens if the limiter itself is down: letting traffic through keeps users happy, blocking it protects the backend.",
        ],
      },
    ],
    costs: [
      { op: "Token bucket state per key", cost: "2 numbers" },
      { op: "Sliding log state per key", cost: "O(limit)" },
      { op: "Shared counter check", cost: "≈ 1 ms" },
    ],
    pitfalls: [
      "Limiting by IP address alone, which punishes everyone behind one gateway.",
      "Reading the counter and writing it in two steps.",
      "Clients that retry a 429 immediately and make the overload worse.",
    ],
    tryIt:
      "Give the token bucket a burst and watch it recover. Then send requests around a window boundary and compare the two window methods.",
    sources: [
      { title: "RFC 6585: status code 429", url: "https://www.rfc-editor.org/rfc/rfc6585" },
      {
        title: "Stripe: scaling your API with rate limiters",
        url: "https://stripe.com/blog/rate-limiters",
      },
    ],
  },
];
