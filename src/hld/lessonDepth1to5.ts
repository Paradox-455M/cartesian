import type { LessonDepth } from "../content/lessonTypes";

export const depth1to5: Record<number, LessonDepth> = {
  1: {
    how: [
      "Start with people: daily active users, and what each does in a day.",
      "Turn actions into a daily count, then divide by 10⁵ (86,400 rounded) for requests per second.",
      "Multiply by a peak factor. Size servers for the peak, not the average.",
      "Storage: items per day × size × retention, then × copies, then leave free space.",
      "Bandwidth: requests per second × bytes per response, separately for in and out.",
      "Compare each number with what one machine can do. The one that exceeds it is what your design is about.",
    ],
    example: {
      title: "a chat app with 5 million daily users",
      steps: [
        "Each sends 20 messages: 100M writes a day ≈ 1,200 /s.",
        "Each message is read about 10 times: ≈ 12,000 reads/s. At 3× peak, about 40,000 requests/s in total.",
        "At 500 bytes with metadata, that is 50 GB a day, about 90 TB over five years and 270 TB with three copies.",
        "Outgoing data is 12,000 × 500 B ≈ 6 MB/s, which is trivial.",
        "Conclusion: bandwidth does not matter here. Storage must be partitioned, and reads need a cache or replicas.",
      ],
    },
    compare: {
      columns: ["If this is large", "It points to", "Typical answer"],
      rows: [
        ["Read rate", "Too much work for one database", "Cache, then read replicas"],
        ["Write rate", "One primary cannot keep up", "Sharding, or a queue to smooth bursts"],
        [
          "Stored data",
          "It does not fit on one machine",
          "Sharding, or object storage for large items",
        ],
        ["Bytes out", "Network cost and capacity", "CDN and compression"],
      ],
    },
    interview: [
      {
        q: "How precise should the numbers be?",
        a: "Within a factor of two or three. Say the assumption, round hard and move on. The point is to decide whether you need one machine or a hundred.",
      },
      {
        q: "What peak factor would you use?",
        a: "2 to 5 for ordinary daily traffic, and far more for events such as ticket sales. Say which you assume and why.",
      },
      {
        q: "What do you do after estimating?",
        a: "State what the numbers imply, for example `this is read-heavy, so I will focus on caching`. Numbers that change no decision were wasted time.",
      },
    ],
  },
  2: {
    how: [
      "The client resolves the name to an address with DNS, unless it has it cached.",
      "It opens a TCP connection: one round trip.",
      "It does a TLS 1.3 handshake: one more round trip.",
      "It sends the request and waits for the response: one round trip plus server time.",
      "It keeps the connection open, so later requests pay only the last step.",
      "HTTP/3 replaces the separate TCP and TLS setup with QUIC, which does both in one handshake.",
    ],
    example: {
      title: "a user 150 ms away from your servers",
      steps: [
        "Cold start, counting DNS as one round trip: 4 round trips = 600 ms, plus 20 ms of work.",
        "Warm connection: 150 + 20 = 170 ms.",
        "Now end TLS at an edge 20 ms away that keeps a warm connection to you: setup costs 3 × 20 = 60 ms.",
        "The request then costs about 20 to the edge, 150 onward and 20 of work: a cold start of about 250 ms instead of 620.",
      ],
    },
    compare: {
      columns: ["Style", "Good for", "Watch out for"],
      rows: [
        ["REST over HTTP", "Public APIs, anything cacheable", "Several calls to build one screen"],
        [
          "GraphQL",
          "Clients that need different shapes of the same data",
          "Expensive queries, harder caching",
        ],
        ["gRPC", "Calls between your own services", "Needs HTTP/2; browsers need a proxy"],
        ["WebSocket", "Both sides send at any time", "Stateful connections to manage"],
      ],
    },
    interview: [
      {
        q: "A `POST` timed out. Did it happen?",
        a: "You cannot know. Send it again with the same idempotency key, and the server returns the saved result instead of doing it twice.",
      },
      {
        q: "How long should the server keep idempotency keys?",
        a: "Longer than any client will retry. Stripe, for example, may remove keys once they are at least 24 hours old.",
      },
      {
        q: "Why a cursor instead of an offset?",
        a: "An offset counts rows, so inserts shift the pages and deep pages scan everything skipped. A cursor names the last row seen.",
      },
      {
        q: "`PUT` or `PATCH`?",
        a: "`PUT` replaces the whole resource and is idempotent. `PATCH` applies a change and is only idempotent if you design it to be.",
      },
    ],
  },
  3: {
    how: [
      "Clients resolve one name to one or a few **virtual IPs**.",
      "Routers can spread packets for that address over several layer 4 balancers (equal-cost multipath).",
      "A layer 4 balancer picks a backend per connection, often with consistent hashing, so the same connection keeps reaching it.",
      "A layer 7 proxy ends TLS, reads each request and picks a server per request.",
      "Health checks and observed errors decide which servers are eligible.",
      "Before removing a server, stop new requests to it and let the open ones finish.",
    ],
    example: {
      title: "12,000 requests a second at 200 ms each",
      steps: [
        "In flight at once: 12,000 × 0.2 = 2,400 requests.",
        "If a server handles 200 at a time, it does 1,000 requests a second, so 12 servers are needed flat out.",
        "Spread 18 over three zones, six in each: losing a zone leaves 12, just enough. Use 21 if you want slack even then.",
        "With a check every 5 s and 3 failures needed, a dead server still receives traffic for about 15 s.",
      ],
    },
    compare: {
      columns: ["Policy", "Use when", "Weakness"],
      rows: [
        ["Round robin", "Requests cost about the same", "Blind to how busy a server is"],
        [
          "Least connections",
          "Durations vary a lot",
          "Needs counts; a fast-failing server looks idle",
        ],
        [
          "Two random choices",
          "Many balancers choosing independently",
          "Slightly less even than a full comparison",
        ],
        [
          "Hashing a key",
          "Each server holds per-key state or cache",
          "A hot key overloads one server",
        ],
      ],
    },
    interview: [
      {
        q: "What if the balancer dies?",
        a: "Run several. Either they share the virtual IP through routing, or a standby takes the address over, with DNS spreading users across sites.",
      },
      {
        q: "All health checks fail at once. What happens?",
        a: "A sensible balancer **fails open** and keeps sending traffic, because the likely cause is a shared dependency or a bad check, not every server dying together.",
      },
      {
        q: "Why can least connections backfire?",
        a: "A broken server that returns errors instantly always has the fewest connections and attracts more traffic. Combine it with error-based ejection.",
      },
    ],
  },
  4: {
    how: [
      "The application builds a key from what it wants, including anything that changes the answer.",
      "On a hit it returns at once.",
      "On a miss it reads the source, stores the value with a TTL and returns it.",
      "On a write it updates the source first, then **deletes** the key, so the next read refills it.",
      "When memory is full the cache evicts. Redis, for instance, approximates LRU by sampling a few keys.",
      "If many requests miss the same key together, let one refill it and have the rest wait or take the old value.",
    ],
    example: {
      title: "10,000 reads a second in front of a database",
      steps: [
        "At a 90% hit rate the database sees 1,000 reads/s.",
        "Average latency with 1 ms for the cache and 20 ms for the database: 0.9 × 1 + 0.1 × 21 = 3 ms.",
        "If the hit rate slips to 80%, database load doubles to 2,000 /s. Watch the **miss** rate.",
        "If the cache restarts empty, all 10,000 /s arrive at once. Plan to warm it or to shed load.",
      ],
    },
    compare: {
      columns: ["Pattern", "Gives you", "Gives up"],
      rows: [
        ["Cache-aside", "Simple, caches only what is read", "First read is slow; brief staleness"],
        ["Read-through", "Loading logic lives in one place", "The cache must know how to load"],
        ["Write-through", "Cache stays fresh", "Slower writes, caches unread data"],
        ["Write-back", "Very fast writes, batched", "Loses unsaved writes on a crash"],
        ["Refresh ahead", "Hot keys rarely miss", "Wasted work on keys nobody reads again"],
      ],
    },
    interview: [
      {
        q: "Why delete rather than update the cached value?",
        a: "Two concurrent writers can update the cache in the opposite order to the database, leaving the older value there. Deleting forces a fresh read. A TTL still backs it up.",
      },
      {
        q: "Someone keeps asking for keys that do not exist. What then?",
        a: "Every request misses and reaches the database. Cache the `not found` answer briefly, or check a Bloom filter first.",
      },
      {
        q: "The source is down. Can the cache help?",
        a: "Keep a soft and a hard TTL: after the soft one, try to refresh, but serve the old value if the source does not answer.",
      },
    ],
  },
  5: {
    how: [
      "The user's request reaches a nearby edge through DNS or anycast.",
      "The edge builds a cache key and looks it up.",
      "A fresh copy is returned directly.",
      "A stale copy is revalidated with the origin using its `ETag`; a `304` means it can be kept.",
      "A miss goes to the origin, often through a shield layer that combines misses from many edges.",
      "The response is stored for as long as its `Cache-Control` allows.",
    ],
    example: {
      title: "100 million requests a day of 200 KB each",
      steps: [
        "That is 20 TB a day delivered to users.",
        "At a 95% hit rate the origin sends 1 TB.",
        "At 90% it sends 2 TB: five points of hit rate doubled your origin traffic.",
        "A query string that differs per user would split the cache and push the hit rate towards zero.",
      ],
    },
    compare: {
      columns: ["Content", "Cache rule", "Why"],
      rows: [
        ["Hashed assets", "`max-age` one year, `immutable`", "A new build has a new name"],
        ["HTML", "`no-cache`", "May be stored but must be revalidated before use"],
        ["Public API data", "Short `s-maxage`", "Many users share one answer"],
        ["Personal pages", "`private` or `no-store`", "Must never reach another user"],
      ],
    },
    interview: [
      {
        q: "What is the difference between `no-cache` and `no-store`?",
        a: "`no-cache` allows storing but requires checking with the origin before reuse. `no-store` forbids keeping a copy at all.",
      },
      {
        q: "Can a CDN help with uncacheable requests?",
        a: "Yes. TLS ends near the user and the edge reuses warm connections to the origin, which removes round trips.",
      },
      {
        q: "How do you serve private files through a CDN?",
        a: "Issue short-lived signed URLs or cookies that the edge checks before serving.",
      },
    ],
  },
};
