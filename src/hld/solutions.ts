import { solutions11to20 } from "./solutions11to20";
import { solutions1to10 } from "./solutions1to10";
import { extraSolutions } from "./solutions-extra";
import type { HldSolution } from "./types";

/** Brief solutions with diagrams, keyed by question slug. Only the question page imports these. */
export const solutions: Record<string, HldSolution> = {
  ...solutions1to10,
  ...solutions11to20,
  ...extraSolutions,
  "url-shortener": {
    overview:
      "A stateless API turns a unique number into a short code and stores `code → URL`. Redirects are read far more often than links are made, so they are served from a **cache** first, and click counting happens off the request path.",
    groups: [
      {
        title: "Clients",
        nodes: [
          {
            id: "client",
            title: "Browser or app",
            detail: "creates and follows links",
            shape: "client",
          },
        ],
      },
      {
        title: "Services",
        nodes: [
          { id: "lb", title: "Load balancer", detail: "spreads requests" },
          { id: "api", title: "Link API", detail: "stateless servers" },
          { id: "ids", title: "ID allocator", detail: "hands out number blocks" },
        ],
      },
      {
        title: "Storage",
        nodes: [
          { id: "cache", title: "Redirect cache", detail: "hot codes, in memory", shape: "store" },
          { id: "db", title: "Links store", detail: "key-value, by code", shape: "store" },
        ],
      },
      {
        title: "Analytics",
        nodes: [
          { id: "clicks", title: "Click queue", detail: "buffers events", shape: "queue" },
          { id: "stats", title: "Click counter", detail: "aggregates later" },
        ],
      },
    ],
    edges: [
      ["client", "lb", "POST /links, GET /code"],
      ["lb", "api", "routes"],
      ["api", "ids", "takes a block"],
      ["api", "cache", "reads first"],
      ["api", "db", "writes, and reads on miss"],
      ["api", "clicks", "records click"],
      ["clicks", "stats", "consumes"],
    ],
    flow: [
      "**Create:** the API takes the next number from its block, encodes it in base 62 and stores `code → URL`, only if that code is not already taken by a custom alias.",
      "A server asks the allocator for a new block only when its current one runs out.",
      "**Redirect:** the API looks the code up in the cache and, on a miss, reads the store and fills the cache.",
      "It answers `302` with the target in `Location`, so later clicks still pass through you.",
      "The click is put on a queue and counted later, so analytics never slows the redirect.",
    ],
  },
  "news-feed": {
    overview:
      "Feeds are **built when a post is written** for ordinary accounts, and **merged when the feed is read** for the few accounts with millions of followers. Each cached feed holds only post ids.",
    groups: [
      {
        title: "Clients",
        nodes: [
          { id: "client", title: "Mobile or web", detail: "posts and scrolls", shape: "client" },
        ],
      },
      {
        title: "Services",
        nodes: [
          { id: "write", title: "Post service", detail: "accepts new posts" },
          { id: "read", title: "Feed service", detail: "assembles a page" },
        ],
      },
      {
        title: "Fan-out",
        nodes: [
          { id: "queue", title: "New-post queue", detail: "absorbs bursts", shape: "queue" },
          { id: "worker", title: "Fan-out workers", detail: "one entry per follower" },
        ],
      },
      {
        title: "Storage",
        nodes: [
          { id: "posts", title: "Posts store", detail: "sharded by author", shape: "store" },
          { id: "follows", title: "Follow graph", detail: "who follows whom", shape: "store" },
          { id: "feeds", title: "Feed cache", detail: "post ids per user", shape: "store" },
        ],
      },
    ],
    edges: [
      ["client", "write", "publish"],
      ["client", "read", "open feed"],
      ["write", "posts", "saves"],
      ["write", "queue", "announces"],
      ["queue", "worker", "delivers"],
      ["worker", "follows", "lists followers"],
      ["worker", "feeds", "pushes post id"],
      ["read", "feeds", "reads ids"],
      ["read", "follows", "finds big accounts"],
      ["read", "posts", "fetches posts, pulls big accounts"],
    ],
    flow: [
      "**Publish:** the post service saves the post, then puts an event on the queue and returns.",
      "Workers look up the author's followers and push the post id onto each cached feed.",
      "For very large accounts they skip this step, to avoid millions of writes for one post.",
      "**Read:** the feed service takes ids from the user's cached feed and merges in recent posts from large accounts they follow.",
      "It fetches the post bodies in one batch and returns a page with a cursor.",
    ],
  },
  "chat-service": {
    overview:
      "Each device keeps one **WebSocket** to a gateway. A message is **stored with a per-conversation sequence number before it is acknowledged**, then delivered to whoever is connected. Devices that were away sync the gap.",
    groups: [
      {
        title: "Clients",
        nodes: [
          { id: "sender", title: "Sender", detail: "WebSocket", shape: "client" },
          { id: "recipient", title: "Recipient", detail: "WebSocket or offline", shape: "client" },
        ],
      },
      {
        title: "Connections",
        nodes: [
          { id: "gateway", title: "Gateways", detail: "hold open sockets" },
          { id: "sessions", title: "Session registry", detail: "user to gateway", shape: "store" },
        ],
      },
      {
        title: "Services",
        nodes: [
          { id: "chat", title: "Chat service", detail: "orders and routes" },
          { id: "push", title: "Push sender", detail: "for offline devices" },
        ],
      },
      {
        title: "Storage",
        nodes: [
          {
            id: "messages",
            title: "Message store",
            detail: "by conversation and sequence",
            shape: "store",
          },
        ],
      },
    ],
    edges: [
      ["sender", "gateway", "send, sync"],
      ["gateway", "chat", "forwards"],
      ["chat", "messages", "persists first"],
      ["chat", "sessions", "finds gateway"],
      ["chat", "gateway", "delivers"],
      ["gateway", "recipient", "message"],
      ["chat", "push", "if offline"],
      ["push", "recipient", "notification"],
    ],
    flow: [
      "The sender's gateway forwards the message, which carries a client-made id so retries are harmless.",
      "The chat service gives it the next sequence number in that conversation and stores it.",
      "Only then does it acknowledge the sender.",
      "It asks the session registry which gateways hold the recipients and delivers through them.",
      "For offline recipients it sends a mobile push.",
      "On reconnect a device asks for everything after its last sequence number.",
      "Recipients report delivered and read up to a sequence number, which is passed back to the sender.",
    ],
  },
  "file-sync": {
    overview:
      "Files are cut into **chunks named by the hash of their content**, so only changed chunks travel. A metadata service records which chunks make up each version, and tells other devices that something changed.",
    groups: [
      {
        title: "Devices",
        nodes: [
          {
            id: "editor",
            title: "Editing device",
            detail: "chunks and hashes files",
            shape: "client",
          },
          {
            id: "other",
            title: "Other devices",
            detail: "follow a change cursor",
            shape: "client",
          },
        ],
      },
      {
        title: "Services",
        nodes: [
          { id: "api", title: "Metadata API", detail: "versions and sharing" },
          { id: "notify", title: "Notifier", detail: "holds open connections" },
        ],
      },
      {
        title: "Storage",
        nodes: [
          {
            id: "meta",
            title: "Metadata database",
            detail: "file versions, chunk lists",
            shape: "store",
          },
          { id: "chunks", title: "Chunk store", detail: "object storage", shape: "store" },
        ],
      },
    ],
    edges: [
      ["editor", "api", "sends chunk hashes"],
      ["editor", "chunks", "uploads missing chunks"],
      ["api", "meta", "commits version"],
      ["api", "notify", "publishes change"],
      ["notify", "other", "something changed"],
      ["other", "api", "gets changes"],
      ["other", "chunks", "downloads new chunks"],
    ],
    flow: [
      "The device splits the edited file into chunks and hashes each one.",
      "It sends the hashes; the API answers with the ones the store does not have.",
      "The device uploads just those chunks straight to the chunk store using short-lived signed links.",
      "The API then commits the new version, so readers never see a half-uploaded file.",
      "The notifier tells other devices, which fetch changes since their cursor and download only new chunks.",
      "If two devices edited offline, both versions are kept.",
      "For a shared folder, the API checks membership before returning changes or chunk links.",
    ],
  },
};
