# HLD content review

Claims are compared with primary sources. "Checked" means the source was fetched and the relevant passage read. Arithmetic is recomputed by hand. Anything not listed here has not been checked against a source.

## Batch 1: chapters 1–5 (2026-12-23)

| Claim | Source | Result |
|---|---|---|
| Memory ≈ 100 ns, datacentre round trip ≈ 0.5 ms, intercontinental ≈ 150 ms | [Latency numbers gist](https://gist.github.com/jboner/2841832) | Matches |
| `PUT`, `DELETE` and safe methods are idempotent | [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) | Matches |
| TLS 1.3 full handshake is one round trip | [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446) | Matches |
| QUIC combines transport and TLS handshakes | [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000) | Matches |
| Idempotency keys replay the first result; may be removed after 24 hours | [Stripe API](https://docs.stripe.com/api/idempotent_requests) | Matches |
| Load balancers can fail open when every server is unhealthy | [AWS Builders' Library](https://aws.amazon.com/builders-library/implementing-health-checks/) | Matches |
| Round robin, least connections, address hashing | [NGINX](https://nginx.org/en/docs/http/load_balancing.html) | Matches |
| Routers spread packets over L4 balancers with ECMP; consistent hashing keeps connections stable | [Maglev](https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/), [SRE book](https://sre.google/sre-book/load-balancing-frontend/) | Matches |
| Redis LRU is approximate, by sampling | [Redis](https://redis.io/docs/latest/develop/reference/eviction/) | Matches |
| Request coalescing, soft and hard TTL, negative caching | [AWS Builders' Library](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/) | Matches |
| `no-cache` requires revalidation; `s-maxage` overrides `max-age` in shared caches | [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control) | Matches |
| Bloom filter: no false negatives, ≈ 9.6 bits per item at 1% | [Wikipedia](https://en.wikipedia.org/wiki/Bloom_filter) | Matches |
| Count-min sketch may overestimate, never underestimates | [Wikipedia](https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch) | Matches |
| Sorted set updates are O(log N) | [Redis](https://redis.io/docs/latest/develop/data-types/sorted-sets/) | Matches |
| Continuous (iteration-level) batching; paged KV cache; separate prefill and decode | [vLLM](https://docs.vllm.ai/en/latest/), [Orca](https://www.usenix.org/conference/osdi22/presentation/yu), [PagedAttention](https://arxiv.org/abs/2309.06180), [DistServe](https://arxiv.org/abs/2401.09670) | Matches |

### Not confirmed by a source
These are stated assumptions or rules of thumb, chosen for the worked examples: peak factor of 2–5, server throughput figures, GPU throughput of 2,500 output tokens/s, 100 bytes per leaderboard entry, edge and origin latencies, and general design advice in trade-off tables. Treat them as assumptions to say out loud, not facts.

### Changed before this batch (self-review)
Fixed: text-sharing bandwidth at 100× (1 TB a day, not 1 GB/s), expired pastes in cache, custom alias collisions, home-region failover.

## Batch 2: chapters 6–10 (2026-12-23)

| Claim | Source | Result |
|---|---|---|
| PostgreSQL's default isolation level is read committed | [PostgreSQL](https://www.postgresql.org/docs/current/transaction-iso.html) | Matches |
| A composite index is most efficient with conditions on leading columns | [PostgreSQL](https://www.postgresql.org/docs/current/indexes-multicolumn.html) | Wording tightened: newer versions can sometimes use a skip scan |
| Streaming replication is asynchronous by default, with a loss window | [PostgreSQL](https://www.postgresql.org/docs/current/warm-standby.html) | Matches |
| GitHub: 43-second network break, about 24 hours of degraded service | [GitHub](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | Matches |
| Virtual nodes even out a ring; hinted handoff and repair | [Cassandra](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html) | Matches. Cassandra itself uses last-write-wins, not vector clocks |
| Hot partitions have per-partition limits | [DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html) | Matches |
| Consistency model hierarchy | [Jepsen](https://jepsen.io/consistency/models) | Matches |
| Geohash prefixes share a cell; nearby points may not share a prefix | [Wikipedia](https://en.wikipedia.org/wiki/Geohash) | Matches |
| Redis stores geo positions as geohash scores in a sorted set | [Redis](https://redis.io/docs/latest/commands/geoadd/) | Matches |
| PostGIS uses an R-tree built on GiST | [PostGIS](https://postgis.net/workshops/postgis-intro/indexing.html) | Matches |
| CRDT merges are commutative, associative and idempotent | [Wikipedia](https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type), [crdt.tech](https://crdt.tech/) | Matches |
| OT is used with a central server in several systems | [Wikipedia](https://en.wikipedia.org/wiki/Operational_transformation) | Matches |

### Not confirmed by a source
Assumptions: server capacities in the sharding example, 100 bytes per indexed place and per edit, the share of users typing, people per document, round-trip times between regions. The Dynamo paper was linked but its text was not re-read in this batch.

## Batch 3: chapters 11–15 (2026-12-23)

| Claim | Source | Result |
|---|---|---|
| Standard queues deliver at least once | [Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html) | Matches |
| Visibility timeout hides a message and can be extended | [Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html) | Matches |
| Exactly-once is offered within Kafka's own transactions | [Confluent](https://docs.confluent.io/kafka/design/delivery-semantics.html) | Matches |
| Outbox pattern | [microservices.io](https://microservices.io/patterns/data/transactional-outbox.html) | Matches |
| `429` may include `Retry-After` | [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) | Matches |
| Token bucket limiter that fails open | [Stripe](https://stripe.com/blog/rate-limiters) | Matches |
| Redis runs a script atomically | [Redis](https://redis.io/docs/latest/develop/programmability/eval-intro/) | Matches |
| UUIDv7 is ordered by a millisecond timestamp | [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) | Matches |
| Snowflake layout 41 + 10 + 12 bits | [Wikipedia](https://en.wikipedia.org/wiki/Snowflake_ID) | Matches |
| `robots.txt` is not access control; cached no longer than 24 hours | [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) | Matches |
| BM25 uses term frequency and rarity | [Wikipedia](https://en.wikipedia.org/wiki/Okapi_BM25) | Matches |
| HNSW and IVF trade recall for speed | [pgvector](https://github.com/pgvector/pgvector), [HNSW](https://arxiv.org/abs/1603.09320) | Matches |
| Indirect prompt injection through retrieved text | [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) | Matches |
| Authentication errors should be generic | [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Matches |

### Not confirmed by a source
Assumptions: worker and provider rates, page and event sizes, passages per document, vector size, how often a shard is slow. The "Tail at Scale" page was opened but only its summary was read; the fan-out percentages are arithmetic on the stated assumption.

## Batch 4: chapters 16–20 (2026-12-23)

| Claim | Source | Result |
|---|---|---|
| WebSocket is two-way, with ping and pong | [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455) | Matches |
| Server-sent events reconnect; few connections per site without HTTP/2 | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) | Matches |
| A majority must be available; 5 nodes survive 2 failures | [Raft](https://raft.github.io/), [etcd FAQ](https://etcd.io/docs/v3.5/faq/) | Matches |
| Fencing tokens protect against paused lock holders | [Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | Matches |
| Sagas use compensation and lack isolation | [microservices.io](https://microservices.io/patterns/data/saga.html) | Matches |
| Retry budgets, jitter, deadlines, load shedding | [Google SRE book](https://sre.google/sre-book/addressing-cascading-failures/) | Matches |
| Shed by criticality | [Google SRE book](https://sre.google/sre-book/handling-overload/) | Matches |
| Circuit breaker states | [Martin Fowler](https://martinfowler.com/bliki/CircuitBreaker.html) | Matches |
| Burn rate 14.4 over 1 hour uses 2% of the budget | [Google SRE workbook](https://sre.google/workbook/alerting-on-slos/) | Matches |
| Four golden signals | [Google SRE book](https://sre.google/sre-book/monitoring-distributed-systems/) | Matches |
| High-cardinality labels are to be avoided | [Prometheus](https://prometheus.io/docs/practices/naming/) | Matches |
| H3 is a hexagonal spatial index with neighbour functions | [H3](https://h3geo.org/docs/) | Matches |

### Not confirmed by a source
Assumptions: connections per gateway, driver and trip volumes, 100 bytes per position, worked-example latencies, and 2 bytes per compressed metric point.
