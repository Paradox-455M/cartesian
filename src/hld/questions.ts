import { extraQuestions } from "./questions-extra";
import { questions9to12 } from "./questions9to12";
import { questions13to20 } from "./questions13to20";
import { PRIMER } from "./shared";
import type { HldQuestion } from "./types";

const questions1to8: HldQuestion[] = [
  {
    chapter: 1,
    slug: "pastebin-capacity",
    title: "Size a text-sharing service",
    difficulty: "Easy",
    prompt:
      "Users paste text and share a link. There are **1 million new pastes a day**, 10 reads for every write, and pastes are kept for 5 years. Estimate the load and pick a storage layout.",
    functional: ["Create a paste and get a short link.", "Open a paste by its link."],
    nonFunctional: ["Reads should feel instant.", "A saved paste must not be lost."],
    estimates: [
      { label: "Writes", value: "1M / 86,400 ≈ 12 /s" },
      { label: "Reads", value: "10 × 12 ≈ 120 /s; about 400 /s total at a 3× peak" },
      { label: "New data", value: "1M × 10 KB (assumed average) = 10 GB a day" },
      { label: "Five years", value: "≈ 18 TB, or about 55 TB with 3 copies" },
      { label: "Read bandwidth", value: "120 × 10 KB ≈ 1.2 MB/s" },
    ],
    api: [
      "`POST /pastes` with `{ text, expiresIn? }` returns `{ id, url }`.",
      "`GET /pastes/{id}` returns the text.",
    ],
    design: [
      "Traffic is small: a few API servers are for availability, not throughput.",
      "Storage is what grows. Put the text in an **object store** and only the id, owner, size and expiry in a database.",
      "Cache popular pastes so a viral link does not hit storage each time, never for longer than they have left to live.",
      "Delete expired pastes with a background job, and refuse to serve them in the meantime.",
    ],
    tradeoffs: [
      {
        choice: "Text in object storage",
        gain: "Cheap, durable, grows without sharding",
        cost: "A second lookup per cold read",
      },
      {
        choice: "Random ids",
        gain: "Links are hard to guess",
        cost: "Must handle the rare collision",
      },
    ],
    followUps: [
      {
        q: "What changes at 100× the writes?",
        a: "About 1,200 writes/s and 1 TB of new data a day (≈ 12 MB/s) is still fine for object storage, but the metadata table will need partitioning by id and compression becomes worth it.",
      },
      {
        q: "How would you support private pastes?",
        a: "Require authentication and check ownership on read. Do not rely on an unguessable link alone, and do not cache private responses in shared caches.",
      },
    ],
    sources: [
      PRIMER,
      {
        title: "Wikipedia: Back-of-the-envelope calculation",
        url: "https://en.wikipedia.org/wiki/Back-of-the-envelope_calculation",
      },
    ],
  },
  {
    chapter: 1,
    slug: "photo-sharing-capacity",
    title: "Size a photo-sharing service",
    difficulty: "Medium",
    prompt:
      "**10 million daily users** each upload a photo every other day and view 50 photos a day. Photos average 2 MB and are kept forever. What are the dominant costs?",
    functional: ["Upload a photo.", "View photos, usually at screen size rather than original."],
    nonFunctional: ["Uploaded photos are never lost.", "Viewing is fast worldwide."],
    estimates: [
      { label: "Uploads", value: "5M a day ≈ 60 /s" },
      { label: "Views", value: "500M a day ≈ 5,800 /s" },
      { label: "New data", value: "5M × 2 MB = 10 TB a day, ≈ 11 TB with thumbnails" },
      { label: "Per year", value: "≈ 4 PB, or 12 PB with 3 copies" },
      { label: "Egress", value: "5,800 × 200 KB ≈ 1.2 GB/s ≈ 9 Gbit/s on average" },
    ],
    api: [
      "`POST /photos` returns a signed upload URL.",
      "`GET /photos/{id}?size=m` redirects to the CDN.",
    ],
    design: [
      "Storage and bandwidth dominate; request rates are modest.",
      "Clients upload **directly to object storage** with a signed URL, so large files skip the API servers.",
      "A queue feeds workers that make the smaller sizes.",
      "Serve views through a CDN; most requests never reach your storage.",
    ],
    tradeoffs: [
      {
        choice: "Resize at upload",
        gain: "Fast, predictable views",
        cost: "Stores sizes that may never be seen",
      },
      {
        choice: "Erasure coding for old photos",
        gain: "Much less than 3× overhead",
        cost: "Slower, costlier rebuilds and reads",
      },
    ],
    followUps: [
      {
        q: "How would you cut the storage bill?",
        a: "Compress to a modern format, move rarely viewed originals to colder storage, and de-duplicate identical uploads by content hash.",
      },
    ],
    sources: [
      PRIMER,
      {
        title: "Latency numbers every programmer should know",
        url: "https://gist.github.com/jboner/2841832",
      },
    ],
  },
  {
    chapter: 2,
    slug: "url-shortener",
    title: "Design a URL shortener",
    difficulty: "Easy",
    prompt:
      "Turn long URLs into short ones and redirect visitors. Expect **100 million new links a month** and 100 redirects for each link created.",
    functional: [
      "Create a short link, optionally with a custom alias and expiry.",
      "Redirect a short link to its target.",
    ],
    nonFunctional: [
      "Redirects are fast and highly available.",
      "A code never points to the wrong URL.",
    ],
    estimates: [
      { label: "Writes", value: "100M / month ≈ 40 /s" },
      { label: "Redirects", value: "≈ 4,000 /s on average" },
      { label: "Links in 5 years", value: "6 billion; at 500 B each ≈ 3 TB" },
      { label: "Code length", value: "62⁷ ≈ 3.5 trillion, so 7 characters are plenty" },
      { label: "Cache", value: "20M hottest links × 500 B ≈ 10 GB" },
    ],
    api: [
      "`POST /links` with `{ url, alias?, expiresAt? }` returns `201` and `{ code }`. Accept an `Idempotency-Key`.",
      "`GET /{code}` returns `302` with `Location`.",
    ],
    design: [
      "Give each server a **block of numeric ids** and encode an id in base 62 to get the code. No collisions, no central bottleneck per request.",
      "Store `code → url` in a key-value store; every lookup is by code.",
      "Custom aliases share that key space, so **insert only if absent**: reject a taken alias, and skip to the next number if a generated code is taken.",
      "Redirects read the cache first. This workload is read-heavy and very skewed, so the hit rate is high.",
      "Send click events to a queue so analytics never slows a redirect.",
    ],
    tradeoffs: [
      {
        choice: "`302` temporary redirect",
        gain: "Every click reaches you, so links can change and be counted",
        cost: "More traffic than `301`",
      },
      {
        choice: "Sequential ids",
        gain: "Simple and collision-free",
        cost: "Codes can be guessed; scramble the id if that matters",
      },
    ],
    followUps: [
      {
        q: "Why not hash the URL?",
        a: "Truncated hashes collide, so you need a check and a retry, and two users shortening the same URL would share one link and its statistics.",
      },
      {
        q: "How do you stop abuse?",
        a: "Rate limit creation per account and address, and check targets against blocklists.",
      },
    ],
    sources: [
      PRIMER,
      { title: "RFC 9110: HTTP Semantics", url: "https://www.rfc-editor.org/rfc/rfc9110" },
    ],
  },
  {
    chapter: 2,
    slug: "comments-api",
    title: "Design a paginated comments API",
    difficulty: "Medium",
    prompt:
      "Design the API behind comments on articles: **5 million new comments a day** and 200 million comment-list views. New comments arrive while people are scrolling.",
    functional: [
      "Post a comment or a reply.",
      "List an article's comments, newest first, a page at a time.",
      "Delete your own comment.",
    ],
    nonFunctional: [
      "Paging never repeats or skips comments.",
      "A retried post does not create duplicates.",
      "Your own comment appears immediately.",
    ],
    estimates: [
      { label: "Writes", value: "5M / day ≈ 60 /s" },
      { label: "Reads", value: "200M / day ≈ 2,300 /s" },
      { label: "Storage", value: "5M × 1 KB = 5 GB a day ≈ 1.8 TB a year" },
    ],
    api: [
      "`POST /articles/{id}/comments` with `Idempotency-Key`, returns `201`.",
      "`GET /articles/{id}/comments?limit=20&after=<cursor>` returns `{ items, nextCursor }`.",
      "`DELETE /comments/{id}` returns `204`.",
    ],
    design: [
      "Index on `(article_id, created_at, id)`. The **cursor** encodes the last `(created_at, id)` seen, and the next page asks for rows older than it.",
      "Cache the first page of busy articles and delete that entry when a comment is added.",
      "Read older pages from replicas. Route a user's reads to the primary briefly after they post, so they see their own comment.",
      "Soft-delete, so replies keep their place in the thread.",
    ],
    tradeoffs: [
      {
        choice: "Cursor paging",
        gain: "Stable and fast at any depth",
        cost: "Cannot jump to page 50",
      },
      { choice: "Read replicas", gain: "Cheap read capacity", cost: "Replication lag" },
    ],
    followUps: [
      {
        q: "What breaks with offset paging?",
        a: "A new comment shifts every row down, so the next page repeats the last item. The database also has to walk past all skipped rows.",
      },
    ],
    sources: [
      { title: "Stripe API: pagination", url: "https://docs.stripe.com/api/pagination" },
      {
        title: "Stripe API: idempotent requests",
        url: "https://docs.stripe.com/api/idempotent_requests",
      },
    ],
  },
  {
    chapter: 3,
    slug: "design-load-balancer",
    title: "Design the balancing tier for an API",
    difficulty: "Medium",
    prompt:
      "An API peaks at **100,000 requests a second** with 50 ms average latency. One app server handles 2,000 a second. Design what sits in front of the servers.",
    functional: [
      "Distribute requests across app servers.",
      "Stop using unhealthy servers and add new ones without downtime.",
      "Terminate TLS.",
    ],
    nonFunctional: ["No single point of failure.", "Adds only a millisecond or so of latency."],
    estimates: [
      { label: "In flight", value: "100,000 /s × 0.05 s = 5,000 requests" },
      { label: "App servers", value: "50 at full load, about 72 to run at 70%" },
      { label: "Balancers", value: "At an assumed 25,000 req/s each: 4, plus 2 spares" },
    ],
    api: [
      "`GET /healthz` on every app server: cheap, and failing when the server cannot serve.",
      "Registry calls to add, drain and remove servers.",
    ],
    design: [
      "Two tiers: a **layer 4** tier spreads connections over several **layer 7** proxies, which route requests.",
      "Proxies pick by least connections, or sample two servers and take the less busy one.",
      "Active health checks plus passive ejection on repeated errors. Drain a server before removing it.",
      "Keep sessions out of the app servers so any of them can serve any request.",
    ],
    tradeoffs: [
      {
        choice: "Layer 7 routing",
        gain: "Path routing, retries, better balance",
        cost: "More CPU and a more complex tier",
      },
      {
        choice: "Active-active balancers",
        gain: "All capacity used, fast failover",
        cost: "Each must be able to absorb a peer's load",
      },
    ],
    followUps: [
      {
        q: "Half the servers fail health checks at once. What should the balancer do?",
        a: "Do not send everything to the remaining half blindly. Cap how many can be ejected, or fall back to the whole pool, and shed low-priority load.",
      },
    ],
    sources: [
      {
        title: "Google SRE book: load balancing at the frontend",
        url: "https://sre.google/sre-book/load-balancing-frontend/",
      },
      {
        title: "Amazon Builders' Library: implementing health checks",
        url: "https://aws.amazon.com/builders-library/implementing-health-checks/",
      },
    ],
  },
  {
    chapter: 3,
    slug: "multi-region-entry",
    title: "Serve users from three regions",
    difficulty: "Hard",
    prompt:
      "A service peaks at **60,000 requests a second** from users on three continents. It must survive the loss of a whole region.",
    functional: [
      "Route each user to a nearby healthy region.",
      "Move traffic away from a failed region.",
    ],
    nonFunctional: [
      "Low latency everywhere.",
      "A region failure causes minutes of impact at most.",
    ],
    estimates: [
      { label: "Per region, normal", value: "≈ 20,000 /s" },
      { label: "Per region, one lost", value: "30,000 /s, so each needs that capacity ready" },
      { label: "Distance", value: "A cross-continent round trip adds 100 ms or more" },
    ],
    api: ["Region health endpoint consumed by DNS or the global balancer."],
    design: [
      "Use **anycast** or geography-aware DNS to send users to the nearest region, with a regional balancer inside each.",
      "Run all regions active. An idle standby is rarely tested and often broken when needed.",
      "Serve reads from a local replica. Give each user a home region for writes to avoid conflicts, and move it if that region fails.",
      "Keep spare capacity so two regions can carry the full peak.",
    ],
    tradeoffs: [
      {
        choice: "Asynchronous replication",
        gain: "Fast local writes",
        cost: "A failover can lose the last few writes",
      },
      {
        choice: "DNS failover",
        gain: "Simple, works anywhere",
        cost: "Clients cache answers, so it is slow to take effect",
      },
    ],
    followUps: [
      {
        q: "What if the writes must never be lost?",
        a: "Commit to a quorum across regions before answering. Every write then pays a cross-region round trip.",
      },
    ],
    sources: [
      {
        title: "Google SRE book: load balancing at the frontend",
        url: "https://sre.google/sre-book/load-balancing-frontend/",
      },
      { title: "Wikipedia: Anycast", url: "https://en.wikipedia.org/wiki/Anycast" },
    ],
  },
  {
    chapter: 4,
    slug: "distributed-cache",
    title: "Design a distributed cache",
    difficulty: "Medium",
    prompt:
      "Build a shared in-memory cache holding **100 GB** and serving **200,000 operations a second**.",
    functional: ["`get`, `set` with TTL, and `delete`.", "Evict when memory is full."],
    nonFunctional: [
      "About a millisecond per operation.",
      "Adding a node moves little data.",
      "Losing a node does not overwhelm the database.",
    ],
    estimates: [
      { label: "Shards", value: "100 GB / 25 GB usable per node = 4" },
      { label: "Nodes", value: "8 with one replica each" },
      { label: "Load per shard", value: "≈ 50,000 ops/s" },
    ],
    api: ["`get(key) → value | miss`", "`set(key, value, ttl)`", "`delete(key)`"],
    design: [
      "Partition keys with **consistent hashing** and virtual nodes, so a change in membership moves only about one node's share.",
      "Each node keeps a hash map plus a recency list for O(1) LRU. Expired keys are dropped on access and by periodic sampling.",
      "Replicate each shard asynchronously and promote the replica on failure.",
      "Handle hot keys with a small in-process cache, or by spreading copies of the key.",
    ],
    tradeoffs: [
      {
        choice: "Client-side routing",
        gain: "No extra network hop",
        cost: "Every client must learn membership changes",
      },
      {
        choice: "Asynchronous replicas",
        gain: "Fast writes",
        cost: "Failover can serve slightly old values",
      },
    ],
    followUps: [
      {
        q: "A very popular key expires. What happens?",
        a: "Many callers miss together. Let one hold a short lease and refill while others wait or use the old value, and add jitter to TTLs.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Consistent hashing",
        url: "https://en.wikipedia.org/wiki/Consistent_hashing",
      },
      {
        title: "Redis: key eviction",
        url: "https://redis.io/docs/latest/develop/reference/eviction/",
      },
    ],
  },
  {
    chapter: 4,
    slug: "news-feed",
    title: "Design a news feed",
    difficulty: "Hard",
    prompt:
      "**10 million daily users** post twice a day and open their feed 10 times a day. The average account has 200 followers; a few have millions.",
    functional: ["Publish a post.", "Show recent posts from followed accounts, paged."],
    nonFunctional: ["The feed loads quickly.", "A new post may take a few seconds to appear."],
    estimates: [
      { label: "Posts", value: "20M a day ≈ 230 /s" },
      { label: "Feed reads", value: "100M a day ≈ 1,200 /s" },
      { label: "Fan-out writes", value: "20M × 200 = 4 billion a day ≈ 46,000 /s" },
      { label: "Feed cache", value: "500 ids × 8 B × 10M users ≈ 40 GB plus overhead" },
    ],
    api: ["`POST /posts`", "`GET /feed?limit=20&after=<cursor>`"],
    design: [
      "For normal accounts, **push**: workers add the post id to each follower's cached feed.",
      "For very large accounts, **pull**: merge their recent posts in when the feed is read.",
      "Cache only post ids in feeds and fetch post bodies in a batch.",
      "Skip fan-out for long-inactive users and rebuild their feed when they return.",
    ],
    tradeoffs: [
      {
        choice: "Push (fan-out on write)",
        gain: "Reads are one cache lookup",
        cost: "Huge write bursts for popular authors",
      },
      { choice: "Pull (fan-out on read)", gain: "Cheap writes", cost: "Slow, expensive reads" },
    ],
    followUps: [
      {
        q: "A post is deleted. How do you remove it from feeds?",
        a: "Do not rewrite every feed. Mark the post deleted and filter it out when the ids are turned into posts.",
      },
    ],
    sources: [
      PRIMER,
      {
        title: "Amazon Builders' Library: caching challenges and strategies",
        url: "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/",
      },
    ],
  },
  {
    chapter: 5,
    slug: "static-asset-delivery",
    title: "Deliver a web app worldwide",
    difficulty: "Easy",
    prompt:
      "A single-page app has **5 million visitors a day**, each downloading about 2 MB of files. Users are on every continent and you deploy several times a day.",
    functional: [
      "Serve HTML, scripts, styles and images.",
      "A deploy reaches users quickly.",
      "A bad deploy can be rolled back.",
    ],
    nonFunctional: [
      "Fast first load everywhere.",
      "No mix of old and new files that breaks the page.",
    ],
    estimates: [
      { label: "Transfer", value: "5M × 2 MB = 10 TB a day ≈ 0.9 Gbit/s on average" },
      { label: "File requests", value: "About 40 per visit: 200M a day ≈ 2,300 /s" },
      { label: "Origin load", value: "At a 95% hit rate, about 0.5 TB a day" },
    ],
    api: [
      "`GET /index.html` with `Cache-Control: no-cache`.",
      "`GET /assets/app.<hash>.js` with `Cache-Control: public, max-age=31536000, immutable`.",
    ],
    design: [
      "Upload each build to object storage, **assets first, HTML last**, so new HTML never points at a missing file.",
      "Give assets hashed names and a one-year lifetime. Make browsers revalidate the HTML.",
      "Keep old assets for several releases, for users who still have an older page open.",
      "Add a shield layer so a miss at many edges becomes one request to storage.",
    ],
    tradeoffs: [
      {
        choice: "Hashed file names",
        gain: "No purging; rollback is just old HTML",
        cost: "Old files accumulate and need cleanup",
      },
      {
        choice: "Revalidating HTML",
        gain: "Deploys are seen at once",
        cost: "A round trip on every page load",
      },
    ],
    followUps: [
      {
        q: "A file with sensitive content was published. What now?",
        a: "Delete it at the origin, purge it from the CDN, and assume copies remain in browsers and third-party caches. Revoke anything secret it contained.",
      },
    ],
    sources: [
      {
        title: "MDN: HTTP caching",
        url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
      },
      { title: "RFC 9111: HTTP Caching", url: "https://www.rfc-editor.org/rfc/rfc9111" },
    ],
  },
  {
    chapter: 5,
    slug: "video-streaming",
    title: "Design video streaming",
    difficulty: "Hard",
    prompt:
      "Users upload videos and others watch them. Plan for **1 million concurrent viewers** and 500 hours of new video a day.",
    functional: [
      "Upload a video.",
      "Watch it on any device and connection speed.",
      "Resume where you left off.",
    ],
    nonFunctional: [
      "Playback starts within a couple of seconds and rarely stalls.",
      "Uploaded videos are not lost.",
    ],
    estimates: [
      { label: "Egress", value: "1M × 5 Mbit/s = 5 Tbit/s" },
      { label: "Per hour of video", value: "All sizes together about 10 Mbit/s ≈ 4.5 GB" },
      { label: "New storage", value: "500 × 4.5 GB ≈ 2.25 TB a day before copies" },
    ],
    api: [
      "`POST /videos` returns a resumable upload URL.",
      "`GET /videos/{id}/manifest` lists the available qualities and segments.",
    ],
    design: [
      "Cut videos into segments of a few seconds and encode each at several qualities.",
      "The player picks the quality per segment from its measured bandwidth (**adaptive bitrate**).",
      "Serve segments through CDNs; they never change, so cache them for a long time.",
      "Transcode from a queue, in parallel by segment, and publish low qualities first.",
      "To resume, the player saves its position every few seconds, keyed by user and video.",
    ],
    tradeoffs: [
      {
        choice: "Short segments",
        gain: "Quicker start and faster quality changes",
        cost: "More requests and weaker compression",
      },
      {
        choice: "Encode every quality up front",
        gain: "Instant playback for all",
        cost: "Wasted work on videos nobody watches",
      },
    ],
    followUps: [
      {
        q: "A new video is suddenly watched by millions. What protects the origin?",
        a: "Collapse concurrent misses into one origin request, add a shield tier, and push popular segments to edges before demand peaks.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Adaptive bitrate streaming",
        url: "https://en.wikipedia.org/wiki/Adaptive_bitrate_streaming",
      },
      {
        title: "Wikipedia: Content delivery network",
        url: "https://en.wikipedia.org/wiki/Content_delivery_network",
      },
    ],
  },
  {
    chapter: 6,
    slug: "order-data-model",
    title: "Model the data for a shop",
    difficulty: "Easy",
    prompt:
      "An online shop takes **1 million orders a day**. Design the storage for customers, products and orders.",
    functional: [
      "Place an order with several items.",
      "List a customer's orders, newest first.",
      "Change a product's price without altering past orders.",
    ],
    nonFunctional: ["An order is saved completely or not at all.", "Order history loads quickly."],
    estimates: [
      { label: "Writes", value: "≈ 12 orders/s on average, about 120 /s at a 10× peak" },
      { label: "Growth", value: "1M × 2 KB = 2 GB a day ≈ 730 GB a year" },
    ],
    api: ["`POST /orders` with `Idempotency-Key`.", "`GET /customers/{id}/orders?after=<cursor>`"],
    design: [
      "Use a relational database: `customers`, `products`, `orders`, `order_items`.",
      "Copy the **price at the time of purchase** into `order_items`.",
      "Index `orders (customer_id, created_at)` for order history.",
      "Create the order and its items and reduce stock in one transaction.",
      "Move old orders to cheaper storage or partition by month as the table grows.",
    ],
    tradeoffs: [
      {
        choice: "Normalised tables",
        gain: "Each fact stored once; constraints work",
        cost: "Reads need joins",
      },
      {
        choice: "Copying the price into the order",
        gain: "History stays true",
        cost: "Some duplication",
      },
    ],
    followUps: [
      {
        q: "Would a document store work?",
        a: "An order with its items fits one document well. You give up easy queries across orders and must enforce references yourself.",
      },
    ],
    sources: [
      { title: "Use The Index, Luke", url: "https://use-the-index-luke.com/" },
      {
        title: "PostgreSQL: indexes",
        url: "https://www.postgresql.org/docs/current/indexes-intro.html",
      },
    ],
  },
  {
    chapter: 6,
    slug: "seat-booking",
    title: "Sell seats without double-booking",
    difficulty: "Hard",
    prompt:
      "A concert has **50,000 seats** and half a million people arrive the moment sales open. No seat may be sold twice.",
    functional: [
      "See which seats are free.",
      "Hold a seat while paying.",
      "Release the hold if payment does not finish.",
    ],
    nonFunctional: ["Never sell a seat twice.", "Stay responsive during the rush."],
    estimates: [
      { label: "Rush", value: "500,000 people refreshing every 5 s = 100,000 requests/s" },
      { label: "Real writes", value: "Only about 50,000 bookings in total" },
    ],
    api: [
      "`GET /events/{id}/seats` may be a few seconds old.",
      "`POST /holds` with `{ seatId }` returns `409` if taken.",
      "`POST /holds/{id}/confirm` after payment.",
    ],
    design: [
      "Let the database decide: `UPDATE seats SET status = 'held', held_by = ?, expires_at = ? WHERE id = ? AND (status = 'free' OR (status = 'held' AND expires_at < now()))`, and check that one row changed.",
      "Each hold has an expiry, so an abandoned seat returns without a cleanup job.",
      "Admit buyers from a **waiting room** at a rate the database can handle.",
      "Serve the seat map from a cache; the conditional update is what guarantees correctness.",
    ],
    tradeoffs: [
      {
        choice: "Conditional update",
        gain: "Correct with no long-held locks",
        cost: "Losers must pick again",
      },
      {
        choice: "Waiting room",
        gain: "Steady, predictable load",
        cost: "People wait before they can browse",
      },
    ],
    followUps: [
      {
        q: "Payment succeeds after the hold expired. What happens?",
        a: "Confirm only if the hold is still yours. Otherwise refund, or assign the seat if it is still free.",
      },
    ],
    sources: [
      {
        title: "PostgreSQL: explicit locking",
        url: "https://www.postgresql.org/docs/current/explicit-locking.html",
      },
      {
        title: "PostgreSQL: transaction isolation",
        url: "https://www.postgresql.org/docs/current/transaction-iso.html",
      },
    ],
  },
  {
    chapter: 7,
    slug: "scale-profile-reads",
    title: "Scale reads of user profiles",
    difficulty: "Medium",
    prompt:
      "Profiles are read **100,000 times a second** and written 1,000 times a second. One database server handles about 20,000 reads a second.",
    functional: ["Read any profile.", "Edit your own and see the change at once."],
    nonFunctional: [
      "Survive the loss of a database server.",
      "Others may see an edit a few seconds late.",
    ],
    estimates: [
      { label: "Replicas needed", value: "5 at full load, 8 to run at about 70%" },
      { label: "Writes", value: "1,000 /s: every replica must also apply all of them" },
    ],
    api: ["`GET /users/{id}`", "`PATCH /users/{id}` returns the new version."],
    design: [
      "Send writes to one primary and reads to replicas.",
      "After an edit, read that user's own profile from the primary for a few seconds.",
      "Put a cache in front; with a high hit rate you need far fewer replicas.",
      "Remove a replica from rotation when its lag passes a limit.",
    ],
    tradeoffs: [
      { choice: "Asynchronous replicas", gain: "Writes do not wait", cost: "Stale reads" },
      {
        choice: "Cache in front",
        gain: "Cheaper than more replicas",
        cost: "Invalidation to get right",
      },
    ],
    followUps: [
      {
        q: "What if writes grow to 50,000 a second?",
        a: "Replicas do not help, because each applies every write. You would shard by user id.",
      },
    ],
    sources: [
      {
        title: "PostgreSQL: log-shipping standby servers",
        url: "https://www.postgresql.org/docs/current/warm-standby.html",
      },
      PRIMER,
    ],
  },
  {
    chapter: 7,
    slug: "database-failover",
    title: "Design automatic database failover",
    difficulty: "Hard",
    prompt:
      "A primary database takes **1,000 writes a second** and has two replicas. If it dies, service should resume within 30 seconds.",
    functional: [
      "Detect a dead primary.",
      "Promote a replica.",
      "Point applications at the new primary.",
    ],
    nonFunctional: [
      "Never two primaries at once.",
      "Lose no acknowledged write, or a stated small number.",
    ],
    estimates: [
      { label: "Detection", value: "1 s checks × 3 failures ≈ 3 s" },
      { label: "At risk when asynchronous", value: "100 ms of lag × 1,000 /s = about 100 writes" },
    ],
    api: [
      "Health and replication-position checks on every node.",
      "A lease held by the current primary.",
    ],
    design: [
      "An odd number of coordinators must agree the primary is gone, so a network split cannot create two.",
      "The primary stops accepting writes when it cannot renew its **lease**, and is fenced off before another is promoted.",
      "Keep one synchronous replica and promote it; no acknowledged write is lost.",
      "Applications connect through a proxy or a name that moves with the primary.",
    ],
    tradeoffs: [
      {
        choice: "Synchronous replica",
        gain: "No lost writes",
        cost: "Writes slow or stop if it fails; keep a second candidate",
      },
      {
        choice: "Short detection time",
        gain: "Less downtime",
        cost: "Failovers triggered by brief stalls",
      },
    ],
    followUps: [
      {
        q: "The old primary comes back. What do you do?",
        a: "Do not let it take writes. Compare its log with the new primary, set aside anything extra for reconciliation, and rebuild it as a replica.",
      },
    ],
    sources: [
      {
        title: "PostgreSQL: high availability",
        url: "https://www.postgresql.org/docs/current/high-availability.html",
      },
      {
        title: "GitHub: October 21 post-incident analysis",
        url: "https://github.blog/news-insights/company-news/oct21-post-incident-analysis/",
      },
    ],
  },
  {
    chapter: 8,
    slug: "chat-message-store",
    title: "Store chat messages",
    difficulty: "Medium",
    prompt:
      "**50 million daily users** send 40 messages each. Conversations are read newest first and history is kept.",
    functional: [
      "Append a message to a conversation.",
      "Load recent messages and scroll back.",
      "List a user's conversations.",
    ],
    nonFunctional: [
      "Messages stay in order within a conversation.",
      "Storage grows by adding machines.",
    ],
    estimates: [
      { label: "Writes", value: "2B a day ≈ 23,000 /s" },
      { label: "Growth", value: "2B × 200 B = 400 GB a day ≈ 146 TB a year, 3× with copies" },
    ],
    api: [
      "`POST /conversations/{id}/messages`",
      "`GET /conversations/{id}/messages?before=<cursor>`",
    ],
    design: [
      "Shard by **conversation id**, so loading a chat touches one shard.",
      "Sort by a per-conversation increasing message id within the shard.",
      "Use a store built for heavy appends and replicate each shard.",
      "Keep a separate table, sharded by user id, for each user's conversation list.",
    ],
    tradeoffs: [
      {
        choice: "Shard by conversation",
        gain: "Fast history reads",
        cost: "A huge group can become a hot shard",
      },
      {
        choice: "Separate conversation list",
        gain: "Fast inbox",
        cost: "Updated asynchronously, so briefly stale",
      },
    ],
    followUps: [
      {
        q: "One group chat is far busier than the rest. What then?",
        a: "Split its history into time buckets so the key becomes conversation plus bucket, and cache the newest page.",
      },
    ],
    sources: [
      {
        title: "AWS: designing partition keys",
        url: "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html",
      },
      { title: "MongoDB: sharding", url: "https://www.mongodb.com/docs/manual/sharding/" },
    ],
  },
  {
    chapter: 8,
    slug: "live-resharding",
    title: "Shard a live database",
    difficulty: "Hard",
    prompt:
      "A **2 TB** table on one server is nearly full and takes traffic all day. Split it over four shards without downtime.",
    functional: [
      "Move existing rows.",
      "Keep serving reads and writes throughout.",
      "Be able to go back.",
    ],
    nonFunctional: ["No lost or duplicated rows.", "Little effect on latency while copying."],
    estimates: [
      { label: "Backfill", value: "2 TB at 50 MB/s ≈ 11 hours" },
      { label: "Buckets", value: "1,024 logical buckets over 4 servers = 256 each" },
    ],
    api: ["A routing layer: `shard_for(key)` backed by a bucket map."],
    design: [
      "Put all access behind a router first, while there is still one database.",
      "Copy existing rows in small throttled batches, and stream ongoing changes from the old log.",
      "Compare the two sides until they match.",
      "Switch **bucket by bucket**: reads first, then writes, with a brief pause per bucket.",
      "Keep the old database updated until you are sure.",
    ],
    tradeoffs: [
      {
        choice: "Change stream",
        gain: "Application writes stay simple",
        cost: "Another pipeline to run and watch",
      },
      {
        choice: "Many logical buckets",
        gain: "Later growth moves whole buckets",
        cost: "A bucket map to store and cache",
      },
    ],
    followUps: [
      {
        q: "Why not have the application write to both?",
        a: "One write can succeed and the other fail, or two writes can arrive in different orders, and the copies drift apart. Following the old database's log avoids both.",
      },
    ],
    sources: [
      {
        title: "Wikipedia: Database shard",
        url: "https://en.wikipedia.org/wiki/Shard_(database_architecture)",
      },
      { title: "MongoDB: sharding", url: "https://www.mongodb.com/docs/manual/sharding/" },
    ],
  },
];

export const questions: HldQuestion[] = [
  ...questions1to8,
  ...questions9to12,
  ...questions13to20,
  ...extraQuestions,
].sort((a, b) => a.chapter - b.chapter);
