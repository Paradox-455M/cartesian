# Algo Playback

An interactive interview handbook for **data structures and algorithms**, **system design**,
**low level design** and **databases**.
Read a short lesson, step through the code line by line while the picture updates, then practise.

It runs entirely in the browser. There is no backend, and your progress stays in `localStorage`.

**[Try it live](https://cartesian-pi.vercel.app)**

![A binary search session: the code with live variable values beside the array it is searching](docs/screenshot.png)

## Quick start

Needs Node.js 22.12+. The tests also need `python3`, to run the Python shown in the app.

```bash
git clone https://github.com/Paradox-455M/cartesian.git
cd cartesian
npm install
npm run dev        # http://localhost:5173
```

## What's inside

Switch between the four tracks with `DSA | HLD | LLD | DB` in the header.

|          | DSA                             | HLD (system design)                           | LLD (object design)                          |
| -------- | ------------------------------- | --------------------------------------------- | -------------------------------------------- |
| Chapters | 22                              | 20, Estimation through Observability          | 10, Objects through Testable Design          |
| Sessions | 2 per chapter, stepping code    | 2 per chapter, tracing a request              | 2 per chapter, objects calling each other    |
| Practice | 115 LeetCode, 44 worked here    | 48 design questions with worked solutions     | 20 design questions with class diagrams      |
| Picture  | arrays, grids, trees, graphs, … | system diagrams and Mermaid architecture maps | object diagrams and Mermaid class diagrams   |

**DB** (databases) has 12 chapters: SQL, keys and modelling, indexes, query plans, transactions,
locking and recovery. Each has two playback sessions, two worked problems and interview questions.
On the query problems you can write your own SQL and run it in the browser.

Every track has a roadmap, progress tracking and streaks.

## Using a session

| Action                          | How                         |
| ------------------------------- | --------------------------- |
| Play or pause                   | <kbd>Space</kbd>            |
| Step back or forward            | <kbd>←</kbd> / <kbd>→</kbd> |
| Jump to the start or end        | <kbd>Home</kbd> / <kbd>End</kbd> |
| Run to the next hit of a line   | Click the line              |
| Change the source of a graph    | Click a vertex              |
| Try your own data               | Edit the inputs             |

**Predict the next line.** Turn it on above the code, and playback stops wherever the code has a
choice to make until you click the line you think runs next.

**Review queue.** A solved item comes due 3 days later, then 7 days after that review, then 21.
The practice page lists what is due; "Forgot" starts the intervals again.

**Play.** Earn XP for predicting lines, finding the one broken line in 32 spot-the-bug puzzles,
the daily challenge, passed reviews and timed mock interviews you score yourself. Levels, a daily goal and badges, all saved in your browser.

**Offline.** Install it from the browser like an app. After one visit, lessons, playback and
questions work without a connection; a diagram does once you have seen it online.

**Page views** are counted on the live site with Vercel Web Analytics. Your progress stays in your browser.

## How it works

**Record, then replay.** Each algorithm is a hand-instrumented TypeScript twin of the Python shown on screen.
`trace(input)` runs it once and records one `Frame` per executed line.
The UI only moves a cursor through that list, so stepping backward is free and every view stays in sync.

```
src/
├── engine/       frame types, algorithms and their registry (DSA)
├── content/      DSA chapters, lessons and problems
├── hld/          system design chapters, scenarios, questions and solutions
├── lld/          object design chapters, sessions and questions
├── db/           database chapters, SQL sessions and problems
├── tracks/       what differs between the tracks
├── components/   code pane, visualisations, inputs, playback controls
├── pages/        roadmap, practice, chapter and question pages
└── hooks/        playback, progress and hash routing
```

Routes are hash based: `#/`, `#/practice` and `#/chapter/N`, the same under `#/hld`, `#/lld` and `#/db`,
plus their `/question/<slug>`.

## Development

```bash
npm run test:e2e   # browser checks; build first, and once: npx playwright install chromium
npm test            # correctness and content tests
npm run typecheck
npm run format      # Prettier
npm run build
```

### Adding an algorithm

1. Create `src/engine/algorithms/foo.ts` with `defineAlgorithm({...})`. Declare editable inputs in
   `fields`, and set `graph` for graph algorithms.
2. Put the Python in `source`. In `trace`, push a frame each time a source line runs, with its
   1-based line number.
3. Add it to `src/engine/registry.ts`.
4. Add its id to one chapter's `algorithmIds` in `src/content/chapters.ts`.
5. If it solves a LeetCode problem, set `leetcode: "<slug>"` and list that slug under the chapter in
   `src/content/problems.ts`.

6. Add a check for it to `src/engine/python_check.py`, which runs the Python against a brute-force
   reference.

The tests check the line numbers, the chapter and problem links, and what the Python returns.

## Credits

The interaction model and DSA chapter topics were inspired by cartesian.app. The code, lessons,
questions and visual design here are original, and this project is not affiliated with that site.

## License

[MIT](LICENSE)
