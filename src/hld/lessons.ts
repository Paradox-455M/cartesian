import type { Lesson } from "../content/lessonTypes";
import { depth1to5 } from "./lessonDepth1to5";
import { depth6to10 } from "./lessonDepth6to10";
import { depth11to15 } from "./lessonDepth11to15";
import { depth16to20 } from "./lessonDepth16to20";
import { lessons9to12 } from "./lessons9to12";
import { lessons13to20 } from "./lessons13to20";
import { PRIMER } from "./shared";

const lessons1to8: Lesson[] = [
  {
    n: 1,
    intro:
      "A design starts with rough numbers. They tell you whether one machine is enough, where the bottleneck will be, and which parts deserve your time. Aim for the **right order of magnitude**, not precision.",
    sections: [
      {
        heading: "Ask before you calculate",
        body: [
          "Pin down who uses the system and how. These four answers drive almost every number:",
        ],
        bullets: [
          "Daily active users.",
          "Actions per user per day, split into reads and writes.",
          "Size of the thing being stored.",
          "How long it is kept.",
        ],
      },
      {
        heading: "Requests per second",
        body: [
          "A day has 86,400 seconds, so **1 million requests a day is about 12 per second**. Multiply the average by a peak factor, commonly 2 to 5, because traffic is never flat.",
          "Keep reads and writes apart. A read-heavy system is helped by caches and replicas; a write-heavy one needs partitioning or buffering.",
        ],
      },
      {
        heading: "Storage and bandwidth",
        body: [
          "Storage is `writes per day × item size × days kept × copies`. Add headroom, since a full disk is an outage.",
          "Bandwidth is `requests per second × response size`. Large media usually makes bandwidth the first limit you hit.",
        ],
      },
    ],
    costs: [
      { op: "Seconds in a day", cost: "≈ 10⁵" },
      { op: "1M requests per day", cost: "≈ 12 /s" },
      { op: "Read from main memory", cost: "≈ 100 ns" },
      { op: "Round trip inside a datacentre", cost: "≈ 0.5 ms" },
      { op: "Round trip between continents", cost: "≈ 100–200 ms" },
    ],
    pitfalls: [
      "Designing for the average and falling over at the peak.",
      "Mixing bits and bytes: network links are quoted in bits per second.",
      "Forgetting replicas, indexes and backups, which can multiply raw storage several times.",
    ],
    tryIt:
      "Change the user count and the read ratio and watch which number grows fastest. Then stretch the retention period and see storage outgrow everything else.",
    sources: [
      PRIMER,
      {
        title: "Latency numbers every programmer should know",
        url: "https://gist.github.com/jboner/2841832",
      },
    ],
  },
  {
    n: 2,
    intro:
      "Services talk over a network that is slow compared with memory and that **sometimes fails halfway**. Good APIs are built around both facts.",
    sections: [
      {
        heading: "What one request costs",
        body: [
          "A first HTTPS request may need a DNS lookup, a TCP handshake and a TLS handshake before the request itself is sent. Reusing connections removes most of that, which is why clients and servers keep pools.",
          "HTTP/2 sends many requests over one connection. HTTP/3 runs over QUIC, which combines the transport and TLS handshakes.",
        ],
      },
      {
        heading: "Shaping an API",
        body: ["Name resources with nouns and let the method say what happens:"],
        bullets: [
          "`GET` reads and changes nothing.",
          "`PUT` replaces and `DELETE` removes; repeating either has the same effect as doing it once.",
          "`POST` creates or triggers, and is **not** safe to repeat by default.",
          "Page long lists with a cursor, not an offset, so new rows do not shift the pages.",
        ],
      },
      {
        heading: "Retries and idempotency",
        body: [
          "A timeout does not tell you whether the server did the work. To retry a `POST` safely, the client sends a unique **idempotency key**, and the server stores the result under that key.",
          "Retry with exponential backoff and some randomness, and give up eventually. Instant retries turn a slow service into a dead one.",
        ],
      },
    ],
    costs: [
      { op: "TCP handshake", cost: "1 round trip" },
      { op: "TLS 1.3 handshake", cost: "1 round trip", note: "after TCP" },
      { op: "Request on an open connection", cost: "1 round trip" },
    ],
    pitfalls: [
      "Calling a remote service in a loop instead of batching.",
      "No timeout, so one stuck dependency ties up every worker.",
      "Checking for the idempotency key and saving it in two separate steps, which lets two retries race.",
    ],
    tryIt:
      "Switch between a new and a reused connection and compare the elapsed time. In the second session, drop the response and turn the idempotency key off.",
    sources: [
      { title: "RFC 9110: HTTP Semantics", url: "https://www.rfc-editor.org/rfc/rfc9110" },
      {
        title: "Stripe API: idempotent requests",
        url: "https://docs.stripe.com/api/idempotent_requests",
      },
    ],
  },
  {
    n: 3,
    intro:
      "One server has a ceiling and will eventually fail. A **load balancer** puts many behind one address, which buys both capacity and availability.",
    sections: [
      {
        heading: "Where it works",
        body: ["The layer decides what the balancer can see:"],
        bullets: [
          "**Layer 4** forwards connections by address and port. It is fast and protocol-agnostic.",
          "**Layer 7** reads the request, so it can route by path or header, retry, and terminate TLS.",
          "**DNS and anycast** spread users across regions before they reach any balancer.",
        ],
      },
      {
        heading: "Choosing a server",
        body: [
          "**Round robin** takes turns and suits requests of similar cost. **Least connections** adapts when some requests run much longer than others. **Hashing** a user or key sends the same caller to the same place.",
          "Keep servers stateless where you can. If session data lives in a shared store, any server can take any request.",
        ],
      },
      {
        heading: "Failure",
        body: [
          "Health checks remove servers that stop answering. Checking often and removing quickly shortens errors but risks ejecting a server over a brief blip.",
          "The balancer itself must not be a single point of failure: run at least two, sharing a virtual address or listed in DNS.",
        ],
      },
    ],
    costs: [
      { op: "Round-robin pick", cost: "O(1)" },
      { op: "Least-connections pick", cost: "O(n)", note: "n servers; sampling two is O(1)" },
      { op: "Worst-case failure detection", cost: "≈ interval × threshold" },
    ],
    pitfalls: [
      "Sticky sessions that pin heavy users to one server and lose their state when it dies.",
      "Running so close to capacity that losing one server overloads the rest.",
      "Health checks that only prove the process is up, not that it can do its job.",
    ],
    tryIt:
      "With durations of 9,1,1 repeating, round robin keeps handing the long requests to one server. Switch strategy and compare the peak.",
    sources: [
      {
        title: "Google SRE book: load balancing in the datacentre",
        url: "https://sre.google/sre-book/load-balancing-datacenter/",
      },
      {
        title: "NGINX: HTTP load balancing",
        url: "https://nginx.org/en/docs/http/load_balancing.html",
      },
    ],
  },
  {
    n: 4,
    intro:
      "A cache keeps a copy of data somewhere faster or closer. It cuts latency and protects the database, in exchange for the chance of **serving something out of date**.",
    sections: [
      {
        heading: "Where caches live",
        body: [
          "Browser, CDN, application memory, a shared cache such as Redis or Memcached, and the database's own buffer. The closer to the user, the faster and the harder to invalidate.",
        ],
      },
      {
        heading: "Reading and writing",
        body: ["The common patterns are:"],
        bullets: [
          "**Cache-aside**: the app reads the cache, then the database on a miss, then fills the cache.",
          "**Write-through**: every write goes to the database and the cache together. Fresh, but slower to write.",
          "**Write-back**: write the cache now and the database later. Fast, but unsaved writes can be lost.",
        ],
      },
      {
        heading: "Leaving the cache",
        body: [
          "A **TTL** bounds how stale an entry can get. An **eviction policy** such as LRU or LFU chooses what to drop when memory is full.",
          "When a popular key expires, many requests can miss at once and stampede the database. Let one request refill it while the others wait or get the old value, and add jitter to TTLs.",
        ],
      },
      {
        heading: "Answering without storing everything",
        body: [
          "Two small structures trade exactness for a great saving in memory, and come up often in design rounds:",
        ],
        bullets: [
          "A **Bloom filter** answers `is this in the set?` with either `definitely not` or `probably`. At a 1% false-positive rate it needs about 9.6 bits per item, so 1 billion keys fit in about 1.2 GB. Use it to skip lookups for things that do not exist. The basic form cannot delete.",
          "A **count-min sketch** estimates how often each item appeared, in fixed memory. It can overcount but never undercounts, which suits finding heavy hitters and hot keys.",
        ],
      },
    ],
    costs: [
      { op: "In-process lookup", cost: "≈ 100 ns" },
      { op: "Shared cache over the network", cost: "≈ 1 ms" },
      { op: "Database query", cost: "≈ 5–50 ms" },
    ],
    pitfalls: [
      "Treating the cache as the only copy.",
      "Updating the database but leaving the old value cached. Delete the key after writing.",
      "Sizing the database for the hit rate and collapsing when the cache restarts empty.",
    ],
    tryIt:
      "Shrink the capacity or the TTL and watch the hit rate fall. Then crash a write-back cache before it flushes.",
    sources: [
      {
        title: "Amazon Builders' Library: caching challenges and strategies",
        url: "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/",
      },
      {
        title: "Redis: key eviction",
        url: "https://redis.io/docs/latest/develop/reference/eviction/",
      },
      { title: "Wikipedia: Bloom filter", url: "https://en.wikipedia.org/wiki/Bloom_filter" },
      {
        title: "Wikipedia: Count–min sketch",
        url: "https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch",
      },
    ],
  },
  {
    n: 5,
    intro:
      "Light takes real time to cross the planet. A **content delivery network** keeps copies of your content in many locations, so most users are answered nearby and your own servers see far less traffic.",
    sections: [
      {
        heading: "How a request finds an edge",
        body: [
          "DNS answers or anycast routing send each user to a nearby location. If that edge has a fresh copy it replies at once. Otherwise it fetches from your **origin**, keeps the response and replies.",
        ],
      },
      {
        heading: "Controlling what is cached",
        body: ["The origin decides, mostly through the `Cache-Control` header:"],
        bullets: [
          "`max-age` says how long a copy stays fresh; `s-maxage` overrides it for shared caches.",
          "`private` and `no-store` keep personal responses out of shared caches.",
          "`ETag` lets a cache ask whether its copy is still current without downloading it again.",
          "The **cache key** is usually the URL plus selected headers. Every extra header splits the cache.",
        ],
      },
      {
        heading: "Changing content",
        body: [
          "Waiting for the TTL is simple but serves old files meanwhile. A **purge** removes them early but takes time to reach every location and does not clear browser caches.",
          "For static assets, put a content hash in the file name and cache it for a year. A new build has new names, so nothing needs purging.",
        ],
      },
    ],
    costs: [
      { op: "Response from a nearby edge", cost: "≈ 10–30 ms" },
      { op: "Response from a distant origin", cost: "≈ 150–300 ms" },
      { op: "Origin traffic at a 95% hit rate", cost: "1/20 of total" },
    ],
    pitfalls: [
      "Caching a personalised page and showing it to another user.",
      "Caching the HTML as long as the assets, so users never pick up new file names.",
      "A purge of everything at once, which sends the full load to the origin.",
    ],
    tryIt:
      "Turn the CDN off and compare the average time. Then deploy a new version with the same URL and count the stale responses.",
    sources: [
      { title: "RFC 9111: HTTP Caching", url: "https://www.rfc-editor.org/rfc/rfc9111" },
      {
        title: "MDN: HTTP caching",
        url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
      },
    ],
  },
  {
    n: 6,
    intro:
      "Most designs stand or fall on the database. Choose a model from **how the data is read and written**, then index for those queries and protect concurrent changes.",
    sections: [
      {
        heading: "Choosing a model",
        body: ["Start with the access patterns, not the product:"],
        bullets: [
          "**Relational**: joins, constraints and transactions. A sound default.",
          "**Key-value**: lookups by one key at very high volume.",
          "**Document**: self-contained records whose shape varies.",
          "**Wide-column**: heavy writes, read by partition and sort order.",
        ],
      },
      {
        heading: "Indexes",
        body: [
          "An index is a separate sorted structure, usually a B-tree, that turns a scan of every row into a few lookups. A composite index works best for queries that filter on its leading columns.",
          "Each index must be updated on every write and takes space, so add the ones your queries need and no more.",
        ],
      },
      {
        heading: "Transactions",
        body: [
          "A transaction groups changes so they all happen or none do. The **isolation level** decides what concurrent transactions can see, and the default in many databases is weaker than people assume.",
          "For read-then-write logic, lock the row, use an atomic update, or check a version number and retry.",
        ],
      },
      {
        heading: "Searching by location",
        body: [
          "A normal index sorts one value, but `what is near me` asks about two at once. Spatial indexes solve this:",
        ],
        bullets: [
          "**Geohash** turns a position into a short string by halving the map again and again. A shared prefix means the same cell, so an ordinary sorted index can search it. Points just across a cell edge have different strings, so also search the eight neighbouring cells.",
          "A **quadtree** splits a square into four whenever it holds too many points, so dense cities get small cells and oceans stay large.",
          "An **R-tree** groups nearby shapes in nested bounding boxes. PostGIS offers it for points, lines and areas.",
        ],
      },
    ],
    costs: [
      { op: "Lookup with a B-tree index", cost: "O(log n)" },
      { op: "Scan without an index", cost: "O(n)" },
      { op: "Write with k indexes", cost: "≈ k + 1 structures updated" },
    ],
    pitfalls: [
      "One query per item in a list, where a single join or `IN` query would do.",
      "Assuming a transaction alone prevents two requests overwriting each other.",
      "Indexing a column inside a function or with a leading wildcard, where a plain index is not used.",
    ],
    tryIt:
      "Count rows examined with and without the index. Then run two deposits at once and find which protections keep both.",
    sources: [
      { title: "Use The Index, Luke", url: "https://use-the-index-luke.com/" },
      {
        title: "PostgreSQL: transaction isolation",
        url: "https://www.postgresql.org/docs/current/transaction-iso.html",
      },
      {
        title: "PostgreSQL: multicolumn indexes",
        url: "https://www.postgresql.org/docs/current/indexes-multicolumn.html",
      },
      { title: "Wikipedia: Geohash", url: "https://en.wikipedia.org/wiki/Geohash" },
      {
        title: "PostGIS: spatial indexing",
        url: "https://postgis.net/workshops/postgis-intro/indexing.html",
      },
    ],
  },
  {
    n: 7,
    intro:
      "**Replication** keeps the same data on several machines. It survives hardware failure and spreads reads, and it raises a new question: how up to date is the copy you are reading?",
    sections: [
      {
        heading: "Who accepts writes",
        body: ["There are three common arrangements:"],
        bullets: [
          "**Single leader**: one primary takes writes and streams its log to replicas.",
          "**Multi-leader**: several nodes accept writes, so conflicts must be resolved.",
          "**Leaderless**: clients write to several nodes and read from several, using quorums.",
        ],
      },
      {
        heading: "Synchronous or not",
        body: [
          "A synchronous replica confirms before the client is answered, so failover loses nothing, but every write waits for it and stalls if it is down.",
          "Asynchronous replicas are fast and independent, but trail behind. Reads from them can miss recent writes, and failover can lose them.",
        ],
      },
      {
        heading: "Living with lag",
        body: [
          "Give users **read-your-own-writes** by reading from the primary for a short time after they write, or by remembering the log position they need. Failover also needs care: two nodes that both believe they are primary will diverge.",
        ],
      },
    ],
    costs: [
      { op: "Synchronous replica in the same datacentre", cost: "+ ≈ 1 ms per write" },
      { op: "Synchronous replica on another continent", cost: "+ ≈ 100 ms per write" },
      { op: "Quorum condition", cost: "W + R > N", note: "read and write sets overlap" },
    ],
    pitfalls: [
      "Treating replicas as backups. A bad delete replicates too.",
      "Adding replicas to fix a write bottleneck, which they do not help.",
      "Automatic failover on one missed heartbeat.",
    ],
    tryIt:
      "Read from a lagging replica right after writing. Then crash the primary and count the acknowledged writes that vanish.",
    sources: [
      {
        title: "PostgreSQL: log-shipping standby servers",
        url: "https://www.postgresql.org/docs/current/warm-standby.html",
      },
      {
        title: "GitHub: October 21 post-incident analysis",
        url: "https://github.blog/news-insights/company-news/oct21-post-incident-analysis/",
      },
    ],
  },
  {
    n: 8,
    intro:
      "When one machine cannot hold the data or absorb the writes, **sharding** splits rows across several. It buys capacity and takes away easy joins, transactions and global ordering.",
    sections: [
      {
        heading: "Picking a shard key",
        body: ["The key decides everything that follows. A good one:"],
        bullets: [
          "Has many distinct values.",
          "Spreads both data and traffic evenly.",
          "Appears in your most common queries, so one shard can answer them.",
        ],
      },
      {
        heading: "Range, hash or directory",
        body: [
          "**Range** sharding keeps neighbouring keys together, which suits range scans but lets sequential keys hammer one shard. **Hash** sharding spreads load but scatters ranges.",
          "A **directory** maps each key or bucket to a shard. It is flexible, and the map itself must be fast and highly available.",
        ],
      },
      {
        heading: "Growing",
        body: [
          "Plain `hash % N` moves most rows when `N` changes. Use many fixed buckets mapped to servers, or consistent hashing, so only a fraction moves.",
          "Queries without the shard key must ask every shard and merge the answers, which is slow and fails if any shard does.",
        ],
      },
    ],
    costs: [
      { op: "Query with the shard key", cost: "1 shard" },
      { op: "Query without it", cost: "all N shards" },
      { op: "Keys moved going from N to N+1 with mod", cost: "≈ N/(N+1)" },
    ],
    pitfalls: [
      "Sharding before trying indexes, caching, replicas and a bigger machine.",
      "A key such as country or status with only a few values.",
      "Forgetting that one celebrity or large customer can overload a shard on its own.",
    ],
    tryIt:
      "Insert sequential ids with range sharding, then switch to hash. Add one shard and see how many keys move.",
    sources: [
      {
        title: "AWS: designing partition keys",
        url: "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html",
      },
      { title: "MongoDB: sharding", url: "https://www.mongodb.com/docs/manual/sharding/" },
    ],
  },
];

export const hldLessons: Lesson[] = [...lessons1to8, ...lessons9to12, ...lessons13to20].map(
  (l) => ({ ...l, deepDive: { ...depth1to5, ...depth6to10, ...depth11to15, ...depth16to20 }[l.n] }),
);

export const hldLessonFor = (n: number) => hldLessons.find((l) => l.n === n);
