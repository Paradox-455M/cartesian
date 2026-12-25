import type { LessonDepth } from "../content/lessonTypes";

export const depth16to20: Record<number, LessonDepth> = {
  16: {
    how: [
      "The client connects to a gateway and authenticates.",
      "The gateway records in a registry that this user is here.",
      "A message for the user is stored first, then published towards that gateway.",
      "The gateway writes it to the open connection.",
      "The client acknowledges the last number it received.",
      "After a drop, it reconnects with a random delay and asks for everything since that number.",
    ],
    example: {
      title: "1 million users online",
      steps: [
        "Polling every 5 seconds is 200,000 requests a second, mostly empty, with 2.5 s average delay.",
        "Open connections at an assumed 100,000 per gateway need 10 gateways, plus spares.",
        "A heartbeat every 30 seconds is about 33,000 small messages a second.",
        "If one gateway dies, 100,000 clients reconnect. Spread over a minute, that is 1,700 a second.",
      ],
    },
    compare: {
      columns: ["Technique", "Good for", "Weakness"],
      rows: [
        ["Short polling", "Rare updates, simplest possible", "Wasted requests and delay"],
        [
          "Long polling",
          "Near-instant updates through any proxy",
          "A new request after every reply",
        ],
        [
          "Server-sent events",
          "One-way feeds; reconnects by itself",
          "One direction; few connections per site without HTTP/2",
        ],
        ["WebSocket", "Frequent traffic both ways", "You handle reconnects and resuming"],
      ],
    },
    interview: [
      {
        q: "How do you find which server holds a user?",
        a: "Keep a registry of user to gateway with an expiry renewed by heartbeats, or publish to a per-user channel that the gateway subscribes to.",
      },
      {
        q: "How do you deploy gateways?",
        a: "Drain gradually: stop new connections, ask clients to reconnect in small groups, and keep gateway logic thin so deploys are rare.",
      },
      {
        q: "What about a user with three devices?",
        a: "Register each connection, deliver to all, and let each device track its own last-received number.",
      },
    ],
  },
  17: {
    how: [
      "Nodes elect a leader for a numbered term; each votes once per term.",
      "Clients send writes to the leader, which appends them to its log.",
      "The leader copies the entry to followers.",
      "Once a majority has stored it, it is **committed** and applied.",
      "If followers stop hearing heartbeats, one starts a new term and asks for votes.",
      "Only a node with an up-to-date log can win, so committed entries survive.",
    ],
    example: {
      title: "five nodes",
      steps: [
        "A majority is 3, so two may fail.",
        "A write commits when the leader and 2 followers have it: the two slowest followers do not matter.",
        "Split 3 and 2 by the network, only the side with 3 can elect a leader and accept writes.",
        "Across three sites as 2, 2 and 1, losing any one site still leaves 3.",
      ],
    },
    compare: {
      columns: ["Need", "Use", "Note"],
      rows: [
        [
          "Choose one leader",
          "A lease in etcd or ZooKeeper",
          "The leader must stop if it cannot renew",
        ],
        ["Protect a resource", "Lease plus fencing token", "The resource must check the token"],
        ["One row, one database", "A conditional update or row lock", "No extra system needed"],
        ["Avoid duplicated effort only", "A simple expiring key", "Sometimes two will run"],
      ],
    },
    interview: [
      {
        q: "Why not four nodes?",
        a: "Four need 3 to agree, so they tolerate one failure, the same as three, with more messages.",
      },
      {
        q: "Can a follower serve reads?",
        a: "It may be behind. Read from the leader after it confirms it still leads, or accept slightly old data.",
      },
      {
        q: "Why is a lock not enough?",
        a: "A holder can pause past its expiry and act afterwards. Only the resource can refuse it.",
      },
    ],
  },
  18: {
    how: [
      "Each service owns its data and exposes an API or events.",
      "A business action starts with a local transaction in one service.",
      "That transaction also writes an outbox event.",
      "The next service reacts, or a coordinator calls it.",
      "If a step fails, completed steps are undone by compensating actions.",
      "Every handler is idempotent because events can arrive again.",
    ],
    example: {
      title: "an order that fails at delivery",
      steps: [
        "Create the order as `pending`, reserve stock, charge the card, then book delivery.",
        "Booking fails. Refund the card, release the stock, mark the order cancelled.",
        "A refund is a new transaction: the customer may see both lines on their statement.",
        "Four services at 99.9% each, all required in one synchronous chain, give about 99.6%.",
      ],
    },
    compare: {
      columns: ["Approach", "Good for", "Weakness"],
      rows: [
        ["Single application", "Small teams, one database", "Deploys and scales as one"],
        ["Orchestrated saga", "Flows with many steps", "A coordinator that knows everyone"],
        ["Choreographed saga", "Loosely coupled reactions", "The overall flow is hard to see"],
        [
          "Two-phase commit",
          "Strict atomicity across a few stores",
          "Participants block if the coordinator fails",
        ],
      ],
    },
    interview: [
      {
        q: "When would you split a service out?",
        a: "When a part needs its own scaling, release pace or owning team, and the data boundary is clear.",
      },
      {
        q: "What if a compensation fails?",
        a: "Retry it until it succeeds, which needs it to be idempotent, and alert a person if it keeps failing.",
      },
      {
        q: "What if a step cannot be undone, like sending an email?",
        a: "Put it last, after everything that might fail.",
      },
    ],
  },
  19: {
    how: [
      "Give every remote call a deadline and pass the remaining time downstream.",
      "Retry only safe calls, in one layer, with backoff and jitter and a budget.",
      "Limit how many calls to each dependency run at once.",
      "Open a breaker when errors rise and fail fast while it is open.",
      "Under overload, refuse the least important work early.",
      "Have a fallback for each dependency and exercise it.",
    ],
    example: {
      title: "a dependency slows down",
      steps: [
        "200 calls a second at 0.1 s keep 20 workers busy.",
        "At 10 s each they would need 2,000, and everything else waits behind them.",
        "A 1 s timeout caps it at 200.",
        "A separate pool of 50 for this dependency caps it at 50: the rest of the service carries on.",
      ],
    },
    compare: {
      columns: ["Tool", "Protects against", "Risk"],
      rows: [
        ["Timeout", "Waiting forever", "Too short kills good requests"],
        ["Retry", "Brief faults", "Multiplies load during an outage"],
        ["Circuit breaker", "Hammering a failing dependency", "Opens on a passing blip"],
        ["Bulkhead", "One dependency taking all workers", "Capacity left idle"],
        ["Load shedding", "Collapse under excess traffic", "Some users are refused"],
      ],
    },
    interview: [
      {
        q: "How do you choose a timeout?",
        a: "From the dependency's high percentile latency plus a margin, within what your own caller is still prepared to wait.",
      },
      {
        q: "Where should retries live?",
        a: "In one layer. Retrying at every layer multiplies attempts.",
      },
      {
        q: "How would you test this?",
        a: "Inject latency and errors deliberately, starting small, and confirm the fallback works.",
      },
    ],
  },
  20: {
    how: [
      "Code is instrumented to emit counters, timings, logs and spans.",
      "A trace id travels with each request across services.",
      "Collectors gather and batch the data.",
      "Metrics are stored as time series; logs and traces are indexed separately.",
      "Rules compare metrics with objectives and page when users are affected.",
      "A responder goes from the alert to the dashboard, then to traces and logs.",
    ],
    example: {
      title: "100 requests: 98 take 100 ms and 2 take 5 s",
      steps: [
        "The average is 198 ms, which describes no request at all.",
        "The median is 100 ms and looks healthy.",
        "The 99th percentile is 5 s and shows the problem.",
        "A trace of one slow request shows which call used the time.",
      ],
    },
    compare: {
      columns: ["Signal", "Answers", "Cost grows with"],
      rows: [
        ["Metrics", "Is it wrong, and since when?", "Number of label combinations"],
        ["Logs", "What exactly happened?", "Traffic and verbosity"],
        ["Traces", "Where did the time go?", "Traffic times sampling rate"],
        ["Profiles", "Which code used the CPU or memory?", "Sampling frequency"],
      ],
    },
    interview: [
      {
        q: "What would you monitor first?",
        a: "Latency, traffic, errors and saturation for each user-facing path.",
      },
      {
        q: "How do you sample traces without losing the bad ones?",
        a: "Decide after the request finishes, keeping errors and slow requests and a small share of the rest.",
      },
      {
        q: "Why not a user id as a metric label?",
        a: "Each value creates a new series. Put it in logs or traces.",
      },
    ],
  },
};
