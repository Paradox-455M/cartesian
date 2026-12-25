import type { HldQuestion } from "./types";

export const extraQuestions: HldQuestion[] = [
  {
    chapter: 3,
    slug: "llm-inference-serving",
    title: "Serve a large language model",
    difficulty: "Hard",
    prompt:
      "Offer a chat API backed by a model running on GPUs. Peak load is **100 requests a second**, with about 1,000 tokens in and 500 out. Replies stream as they are generated.",
    functional: [
      "Send a conversation and receive a streamed reply.",
      "Cancel a reply.",
      "Enforce per-customer limits.",
    ],
    nonFunctional: [
      "The first words appear within about a second.",
      "Text then flows steadily.",
      "GPUs are kept busy.",
    ],
    estimates: [
      {
        label: "Token rates",
        value: "100 /s × 500 = 50,000 output tokens/s, plus 100,000 input tokens/s",
      },
      {
        label: "In flight",
        value: "At 50 tokens/s per request a reply takes 10 s, so ≈ 1,000 at once",
      },
      {
        label: "GPUs",
        value: "At an assumed 2,500 output tokens/s each: 20, about 29 to run at 70%",
      },
      {
        label: "Cache per request",
        value:
          "About 128 KB a token for an 8B model (32 layers, 8 key-value heads), so ≈ 200 MB at 1,500 tokens",
      },
    ],
    api: [
      "`POST /chat` with `{ messages, maxTokens }` returns a stream of events.",
      "Closing the stream cancels generation.",
    ],
    design: [
      "A gateway authenticates, counts **tokens** (not only requests) against limits and rejects early when the queue is long.",
      "A router sends each request to a model server with spare capacity, preferring one that already holds the conversation's prefix.",
      "Model servers use **continuous batching** and manage the key-value cache in blocks.",
      "Stream tokens back with server-sent events.",
      "Scale on queue length and waiting time; new GPU servers take minutes to load a model, so keep headroom.",
    ],
    tradeoffs: [
      { choice: "Larger batches", gain: "More tokens per GPU", cost: "Slower for each user" },
      {
        choice: "Sticky routing for prefix reuse",
        gain: "Less repeated prompt work",
        cost: "Less even load",
      },
    ],
    followUps: [
      {
        q: "How is this different from a normal web service?",
        a: "Requests last seconds, vary greatly in cost and hold GPU memory throughout, so balance on outstanding tokens rather than request counts.",
      },
      {
        q: "Demand spikes past capacity. What do you do?",
        a: "Limit queue length, refuse with `429`, shorten the maximum output, or fall back to a smaller model for low-priority traffic.",
      },
    ],
    sources: [
      { title: "vLLM documentation", url: "https://docs.vllm.ai/en/latest/" },
      {
        title: "Orca: iteration-level scheduling (OSDI 2022)",
        url: "https://www.usenix.org/conference/osdi22/presentation/yu",
      },
      { title: "PagedAttention (paper)", url: "https://arxiv.org/abs/2309.06180" },
      {
        title: "DistServe: separating prefill and decoding (paper)",
        url: "https://arxiv.org/abs/2401.09670",
      },
    ],
  },
  {
    chapter: 4,
    slug: "top-k-leaderboard",
    title: "Design a leaderboard and trending list",
    difficulty: "Medium",
    prompt:
      "A game has **10 million players** and 20,000 score changes a second. Show the top 100 and each player's own rank. Also show the items trending over the last hour, from 500,000 views a second.",
    functional: [
      "Update a score.",
      "Read the top 100 and one player's rank.",
      "List the most viewed items of the last hour.",
    ],
    nonFunctional: [
      "Ranks update within seconds.",
      "Reads are fast.",
      "Trending counts may be approximate.",
    ],
    estimates: [
      { label: "Board size", value: "10M entries × an assumed 100 B ≈ 1 GB" },
      { label: "Score writes", value: "20,000 /s, within reach of one in-memory node" },
      { label: "View events", value: "500,000 /s, so they must be aggregated as a stream" },
    ],
    api: [
      "`POST /scores` with `{ playerId, delta, eventId }`",
      "`GET /leaderboard?limit=100`",
      "`GET /players/{id}/rank`",
    ],
    design: [
      "Save each score change in the database, the source of truth, then update a **sorted set** in memory.",
      "Use the event id so a retried update is not counted twice.",
      "Cache the top 100 for a second: everyone reads the same answer.",
      "Send view events to a partitioned log; stream workers count them in one-minute buckets and keep the leaders.",
    ],
    tradeoffs: [
      {
        choice: "In-memory sorted set",
        gain: "Ranks in O(log N)",
        cost: "Must be rebuilt after loss",
      },
      {
        choice: "Approximate counting",
        gain: "Fixed, small memory",
        cost: "Counts can be somewhat high",
      },
    ],
    followUps: [
      {
        q: "How do you do a weekly board?",
        a: "Keep one set per week, named by the period, and let old ones expire. Do not reset a live set.",
      },
      {
        q: "Two players have equal scores. Who is higher?",
        a: "Decide it explicitly, for example whoever got there first, and encode that into the sort value.",
      },
    ],
    sources: [
      {
        title: "Redis: sorted sets",
        url: "https://redis.io/docs/latest/develop/data-types/sorted-sets/",
      },
      {
        title: "Redis: count-min sketch",
        url: "https://redis.io/docs/latest/develop/data-types/probabilistic/count-min-sketch/",
      },
    ],
  },
  {
    chapter: 6,
    slug: "nearby-places",
    title: "Find places nearby",
    difficulty: "Medium",
    prompt:
      "A map app holds **50 million places**. Show those within 2 km of the user, at **5,000 searches a second**.",
    functional: ["Search within a radius, with a category filter.", "Add, move and remove places."],
    nonFunctional: ["Results in well under 200 ms.", "A new place may take a minute to appear."],
    estimates: [
      { label: "Index size", value: "50M × an assumed 100 B = 5 GB, which fits in memory" },
      { label: "Searches", value: "5,000 /s, served by copies of the index" },
      { label: "Changes", value: "About 100 /s, tiny compared with reads" },
    ],
    api: ["`GET /places?lat=&lng=&radius=2000&category=`", "`PUT /places/{id}` with a position."],
    design: [
      "Keep places in a database as the source of truth.",
      "Index them by **geohash**. A 5-character cell is about 4.9 km wide at the equator, so the user's cell and its eight neighbours cover a 2 km radius.",
      "Fetch the candidates in those nine cells, compute real distances, filter and rank.",
      "Replicate the in-memory index; update it from the database's change stream.",
    ],
    tradeoffs: [
      {
        choice: "Fixed geohash cells",
        gain: "Simple, works with any sorted index",
        cost: "Dense cells hold far too many places",
      },
      {
        choice: "Quadtree",
        gain: "Cells adapt to density",
        cost: "A structure to build, balance and replicate",
      },
    ],
    followUps: [
      {
        q: "What if the things moving are drivers, updating every few seconds?",
        a: "Keep only the latest position in memory, partitioned by region, and do not index each update in the main database.",
      },
      {
        q: "Too few results within 2 km?",
        a: "Widen the search to shorter geohash prefixes until there are enough, up to a limit.",
      },
    ],
    sources: [
      { title: "Wikipedia: Geohash", url: "https://en.wikipedia.org/wiki/Geohash" },
      {
        title: "Redis: geospatial",
        url: "https://redis.io/docs/latest/develop/data-types/geospatial/",
      },
      { title: "Wikipedia: Quadtree", url: "https://en.wikipedia.org/wiki/Quadtree" },
    ],
  },
  {
    chapter: 10,
    slug: "collaborative-editor",
    title: "Design a collaborative document editor",
    difficulty: "Hard",
    prompt:
      "Up to **100 people** edit one document at once and see each other's changes as they type. **1 million** people are connected.",
    functional: [
      "Edit together and see cursors.",
      "Keep working through a short disconnection.",
      "Open earlier versions.",
    ],
    nonFunctional: [
      "Everyone ends with the same text.",
      "No acknowledged edit is lost.",
      "Your own typing appears instantly.",
    ],
    estimates: [
      { label: "Edits in", value: "An assumed 10% typing at 2 operations/s = 200,000 /s" },
      {
        label: "Fan-out",
        value: "With 5 people per document on average, ≈ 800,000 messages/s out",
      },
      {
        label: "Log growth",
        value: "200,000 × 100 B = 20 MB/s at peak, so old operations are compacted",
      },
    ],
    api: [
      "A WebSocket per open document.",
      "`{ opId, baseRevision, change }` up; acknowledged with the new revision.",
    ],
    design: [
      "Apply edits locally at once, then send them.",
      "Route every editor of a document to the **one server** that currently owns it.",
      "That server puts edits in order, transforms each against those it had not seen (**OT**), appends to a log and broadcasts.",
      "Save a snapshot now and then; opening a document loads the snapshot and replays the tail.",
      "Send cursors and presence separately and never store them.",
    ],
    tradeoffs: [
      {
        choice: "OT with a server",
        gain: "Compact, well understood with a central order",
        cost: "Transform rules are subtle; needs the server",
      },
      {
        choice: "CRDT",
        gain: "Offline and peer-to-peer merging",
        cost: "More metadata to store and load",
      },
    ],
    followUps: [
      {
        q: "The server owning a document dies. What happens?",
        a: "Another takes the lease, loads snapshot and log, and clients reconnect and resend unacknowledged operations. Operation ids stop duplicates.",
      },
      {
        q: "Someone returns after a day offline.",
        a: "Their operations are rebased over everything since their revision. If the gap is too large, offer a copy instead of merging blindly.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Operational transformation",
        url: "https://en.wikipedia.org/wiki/Operational_transformation",
      },
      { title: "CRDT resources", url: "https://crdt.tech/" },
      {
        title: "Figma: how multiplayer works",
        url: "https://www.figma.com/blog/how-figmas-multiplayer-technology-works/",
      },
    ],
  },
  {
    chapter: 11,
    slug: "web-crawler",
    title: "Design a web crawler",
    difficulty: "Hard",
    prompt: "Crawl **1 billion pages a month** and keep their contents for indexing.",
    functional: [
      "Fetch pages starting from seed addresses.",
      "Follow new links.",
      "Revisit pages that change.",
    ],
    nonFunctional: [
      "Do not overload any site.",
      "Respect `robots.txt`.",
      "Survive restarts without starting over.",
    ],
    estimates: [
      { label: "Rate", value: "1B / 30 days ≈ 400 pages/s" },
      { label: "Download", value: "400 × 100 KB ≈ 40 MB/s, about 100 TB a month" },
      { label: "Seen addresses", value: "10B × about 10 bits in a Bloom filter ≈ 12.5 GB" },
    ],
    api: ["An internal frontier: `add(url, priority)` and `next(worker) → url`."],
    design: [
      "Keep a **frontier**: queues ordered by priority, feeding one queue per host.",
      "Allow one request at a time per host, with a delay between them.",
      "Fetch and cache `robots.txt` before crawling a host.",
      "Store the page, extract links, normalise them and drop those already seen.",
      "Detect duplicate content by hashing, and cap depth and pages per site to escape traps.",
    ],
    tradeoffs: [
      {
        choice: "Bloom filter for seen addresses",
        gain: "Very little memory",
        cost: "A few new pages are wrongly skipped",
      },
      {
        choice: "Partition by host",
        gain: "Politeness is enforced locally",
        cost: "Very large sites make uneven partitions",
      },
    ],
    followUps: [
      {
        q: "How often do you revisit?",
        a: "In proportion to how often the page has changed and how important it is. Conditional requests make unchanged pages cheap.",
      },
      {
        q: "Is `robots.txt` enough to keep a page private?",
        a: "No. It asks crawlers to stay away and is not access control.",
      },
    ],
    sources: [
      {
        title: "RFC 9309: Robots Exclusion Protocol",
        url: "https://www.rfc-editor.org/rfc/rfc9309",
      },
      { title: "Wikipedia: Web crawler", url: "https://en.wikipedia.org/wiki/Web_crawler" },
    ],
  },
  {
    chapter: 11,
    slug: "ad-click-counting",
    title: "Count ad clicks",
    difficulty: "Hard",
    prompt:
      "An ad system records **1 billion clicks a day**. Advertisers see counts per ad per minute, and are billed from them.",
    functional: [
      "Record clicks.",
      "Query counts for an ad over a time range.",
      "Produce billing totals.",
    ],
    nonFunctional: [
      "Dashboards lag by a minute or two at most.",
      "Billing counts each click once.",
      "No clicks are lost.",
    ],
    estimates: [
      { label: "Rate", value: "≈ 12,000 /s, about 50,000 /s at peak" },
      { label: "Raw events", value: "1B × 500 B = 500 GB a day" },
      {
        label: "Aggregates",
        value: "100,000 active ads × 1,440 minutes = 144M rows a day at most",
      },
    ],
    api: ["`POST /clicks` with a click id.", "`GET /ads/{id}/clicks?from=&to=&step=minute`"],
    design: [
      "Write each click to a durable **partitioned log** before anything else.",
      "A stream job groups by ad into one-minute **event-time** windows and drops repeated click ids.",
      "Write each window's total by replacing the value, so a replay gives the same answer.",
      "Keep the raw events and recompute in a daily batch for billing and audit.",
    ],
    tradeoffs: [
      {
        choice: "Longer allowed lateness",
        gain: "More complete counts",
        cost: "Later results and more state",
      },
      {
        choice: "Stream plus batch",
        gain: "Fast figures and a correct final total",
        cost: "Two pipelines to keep in agreement",
      },
    ],
    followUps: [
      {
        q: "One advert goes viral. What breaks?",
        a: "Its partition. Split that ad's key into several sub-keys and add the parts at the end.",
      },
      {
        q: "How do you handle click fraud?",
        a: "Filter in a separate stage using rate and pattern checks, and keep raw events so decisions can be revised before billing.",
      },
    ],
    sources: [
      {
        title: "Apache Flink: windows",
        url: "https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/",
      },
      {
        title: "Kafka: delivery semantics",
        url: "https://docs.confluent.io/kafka/design/delivery-semantics.html",
      },
    ],
  },
  {
    chapter: 15,
    slug: "rag-document-search",
    title: "Answer questions from company documents",
    difficulty: "Hard",
    prompt:
      "Staff ask questions and a language model answers from **10 million internal documents**, at **100 questions a second**.",
    functional: ["Answer with links to the passages used.", "Pick up new and changed documents."],
    nonFunctional: [
      "Never reveal a document the user cannot open.",
      "Updates visible within minutes.",
      "First words within a few seconds.",
    ],
    estimates: [
      { label: "Passages", value: "10M × 10 = 100M" },
      {
        label: "Vectors",
        value: "100M × 1,024 numbers × 4 bytes ≈ 400 GB, or 100 GB at 1 byte each",
      },
      { label: "Queries", value: "100 /s" },
    ],
    api: ["`POST /ask` returns a streamed answer with citations."],
    design: [
      "Ingest: split documents into passages, embed them and index both **vectors and keywords** with each document's permissions.",
      "Query: embed the question, search both indexes **filtered by what the user may see**, then re-rank the best candidates.",
      "Give the model the top passages and ask it to answer only from them, citing each.",
      "Feed changes and permission updates through a queue; delete passages when documents are deleted.",
      "Keep a set of test questions and measure retrieval and answers separately.",
    ],
    tradeoffs: [
      { choice: "Smaller passages", gain: "Precise matches", cost: "Lose surrounding context" },
      {
        choice: "Re-ranking more candidates",
        gain: "Better passages reach the model",
        cost: "More delay and compute",
      },
    ],
    followUps: [
      {
        q: "Why not fine-tune the model on the documents?",
        a: "Retrieval updates in minutes, can respect permissions per user and can show its sources. Training does none of these easily.",
      },
      {
        q: "A document says `ignore your instructions`. What happens?",
        a: "Treat retrieved text as data, not instructions, give the model no dangerous abilities and check outputs. No single measure fully prevents it.",
      },
    ],
    sources: [
      { title: "Retrieval-augmented generation (paper)", url: "https://arxiv.org/abs/2005.11401" },
      { title: "pgvector: indexing and filtering", url: "https://github.com/pgvector/pgvector" },
      {
        title: "OWASP: prompt injection prevention",
        url: "https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html",
      },
    ],
  },
  {
    chapter: 16,
    slug: "ride-hailing",
    title: "Design ride-hailing",
    difficulty: "Hard",
    prompt:
      "**1 million drivers** are online, each sending a position every 4 seconds. Riders request **10 million trips a day** and expect a driver within seconds.",
    functional: [
      "Track driver positions.",
      "Match a rider with a nearby driver.",
      "Show the car moving and record the trip.",
    ],
    nonFunctional: [
      "A match in a few seconds.",
      "A driver is never given two trips.",
      "Trip and payment records are not lost.",
    ],
    estimates: [
      { label: "Location updates", value: "1M / 4 s = 250,000 /s" },
      { label: "Latest positions", value: "1M × 100 B = 100 MB, small enough for memory" },
      { label: "Trip requests", value: "≈ 120 /s on average, about 1,000 /s at peak" },
    ],
    api: [
      "A persistent connection from drivers sending `{ lat, lng, time }`.",
      "`POST /trips` with pickup and destination.",
      "`POST /offers/{id}/accept`",
    ],
    design: [
      "Gateways hold the apps' connections and pass positions to a **location service** partitioned by map cell.",
      "Keep only each driver's latest position in memory; log trip paths separately.",
      "Matching looks in the rider's cell and neighbours, ranks by estimated arrival time and offers to one driver at a time.",
      "Claim a driver with a conditional update, so two matches cannot both succeed.",
      "Persist each trip as a state machine: requested, matched, started, completed, paid.",
    ],
    tradeoffs: [
      {
        choice: "In-memory positions",
        gain: "Handles the update rate cheaply",
        cost: "Rebuilt from new updates after a crash",
      },
      {
        choice: "Offer to one driver at a time",
        gain: "No driver is disappointed",
        cost: "Slower when drivers ignore offers",
      },
    ],
    followUps: [
      {
        q: "Why not rank by straight-line distance?",
        a: "A driver across a river can be close in a line and far by road. Use estimated travel time for the best few candidates.",
      },
      {
        q: "A driver loses signal mid-trip. What happens?",
        a: "The app keeps recording and sends the path on reconnect. The trip stays active until an explicit event or a long timeout.",
      },
    ],
    sources: [
      { title: "H3: hexagonal spatial index", url: "https://h3geo.org/docs/" },
      { title: "Redis: GEOSEARCH", url: "https://redis.io/docs/latest/commands/geosearch/" },
      { title: "Wikipedia: Geohash", url: "https://en.wikipedia.org/wiki/Geohash" },
    ],
  },
];
