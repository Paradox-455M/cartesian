# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

"Algo Playback": a client-only React + TypeScript + Vite handbook with four tracks, the fourth being DB (databases, 12 chapters, all written): DSA (22 chapters, LeetCode practice), HLD / system design (20 chapters, all written) and LLD / object design (10 chapters, all written). HLD and LLD have on-site questions with worked solutions. Each open chapter has a lesson, two playback sessions and practice tracking. No backend.

## Commands

```bash
npm run dev          # http://localhost:5173
npm test             # vitest run src
npm run test:e2e     # browser smoke test; needs a build and `npx playwright install chromium`
npm run typecheck
npm run format       # Prettier, 100 columns
npm run build        # tsc -b && vite build

npx vitest run src/engine/engine.test.ts     # one file
npx vitest run -t "chapter 4"                # tests matching a name
npx vitest run -t "binary-search:"           # registry-wide checks for one algorithm
```

There is no linter. `tsc` (strict, `noUnused*`) is the only static check.

This directory is its own git repository. Do not stage, commit or clean unless asked.

## Architecture

**Record, then replay.** Each algorithm in `src/engine/algorithms/` is a hand-instrumented TypeScript twin of the Python `source` string shown on screen. `trace(input)` runs once and returns a `Frame[]`, one per executed source line (`line` is 1-based into `source`). The UI only indexes into that list, so visualization components stay pure functions of a frame. Editing the Python means re-checking every line number in `trace`. Frames must hold copies of mutable state, not live references.

**Tracks.** Shared pages and components take a `Track` (`src/tracks/`: chapters, lessons, session lookup, practice items, UI wording) and must not import DSA or HLD data directly. That also keeps each track a separate download: `useTrack` imports it dynamically, and one static import of its data from shared code (`App`, hooks, components) pulls it back into the main bundle. Routing takes chapter limits from `tracks/counts.ts` for the same reason. Add wording or behaviour that differs by track to the `Track` type, not as `id === "hld"` branches.

**Loading.** The roadmap does not download chapter code: `App` asks for the track, `ChapterPage` and the lesson text (`tracks/lessons.ts`) together, through `hooks/useLoaded.ts`. Chapters deliberately avoid `Suspense`, which delays showing content.

**Offline** is our own service worker, `src/offline/sw.js`, filled in at build time by the `serviceWorker` plugin in `vite.config.ts`: pages are network-first, the app's own files are saved on install, and everything else under `/assets/` (diagrams, SQLite) is saved on first use. A new worker waits until old pages close.

**Security headers** are in `vercel.json`. The CSP allows only same-origin assets (fonts are self-hosted), so a new third-party resource must be added there.

**Data flow:** `track.sessionById` → `ChapterPage` picks an algorithm → `Session` (keyed by `algo.id`, owns the editable input, memoizes the trace) → `usePlayback` cursor → `CodePane`, the views, `Scrubber`. `InputEditor` is generated from `Algorithm.fields`; graph algorithms additionally set `graph` and keep a `GraphInput` under `input.graph`.

**Visual state** is whichever of `array`, `grid`, `tree`, `list`, `stacks`, `graph`, `arch` a frame carries (plus `aux` lists for queues and call stacks). A new kind needs a type in `engine/types.ts`, a view component and a render branch in `Session.tsx`.

**DSA content is linked by ids** across four places, and tests enforce most of it:
- `content/chapters.ts`: `algorithmIds` (each algorithm in exactly one chapter) and `requires` (drives the roadmap layout)
- `content/lessons/part1-4.ts`: one `Lesson` per chapter number
- `content/problems.ts`: LeetCode problems per chapter; an algorithm's `leetcode` slug must be in its chapter's list
- `engine/registry.ts`: every algorithm

Routing is hash-based with no router library: `#/`, `#/practice`, `#/chapter/N`, the same under `#/hld`, `#/lld` and `#/db` likewise, plus `/question/<slug>` under HLD, LLD, DB and (for worked problems) DSA. Progress is in localStorage (`hooks/useProgress.ts`, versioned key) and shared by both tracks: DSA keys are the LeetCode slug, HLD keys are `hld:<slug>`, LLD keys `lld:<slug>`. Streaks and "Reset progress" cover all tracks. Review history is a second key (`hooks/useReviews.ts`); both go through `hooks/store.ts`.

**DSA depth** (chapters 1 to 12 so far). Deep dives are `content/lessonDepth*.ts`, joined in `content/lessons/index.ts`. Worked problems are `content/solutions/` (two per chapter, prompts in our own words), shown at `#/question/<slug>`; add the slug to `solutions/slugs.ts` too. `solutions.test.ts` runs every approach on the examples and random inputs (generators in `content/solutions_check.py`) and raises `DEEP` as chapters are added. A DSA progress key is the bare slug.

## HLD track (`src/hld/`)

A session ("scenario") is the same `Algorithm` object as in DSA: `source` is Python-like pseudocode, plus `arch(input)` for the system diagram. Scenarios use `recorder(source)` and address lines by a text snippet, not a number; a snippet must match exactly one line or `trace` throws. They have their own registry (`scenarios/index.ts`), separate from `engine/registry.ts`.

All 20 chapters are open. A new one needs `algorithmIds` in `chapters.ts`, a lesson, at least two questions and a higher `OPEN_CHAPTERS`; open chapters must be contiguous from 1, and `hld.test.ts` expects exactly two sessions and at least two questions each.

**Question diagrams.** Every question has a brief solution (`src/hld/solutions*.ts`, keyed by slug; only `QuestionPage` imports them): overview, grouped diagram and request flow. `hld/mermaid.ts` turns it into Mermaid. Diagrams (HLD, LLD, DB) are drawn ahead of time: after changing one, run `npm run diagrams` and commit `src/diagrams/svg/` (a test fails otherwise; `-- --all` redraws everything after a Mermaid or theme change). App code must not import `mermaid`, which is far larger than the rest of the app. Node ids must be letters only and not Mermaid keywords (`graph`, `end`, `class`…), which fail only at render time.

**HLD depth.** Longer lesson material is `Lesson.deepDive` (`hld/lessonDepth*.ts`); question deep dives are in `hld/deepDives*.ts`. All 20 chapters have both, enforced by `hld.test.ts`. What was checked against which source is in `docs/hld-review.md`.

## Play (`src/play/`, `#/play`)

XP rules are in `hooks/useGame.ts` (awards keyed so nothing pays twice). A mock interview is the question page at `/question/<slug>/mock`; database interviews draw only from the schema design problems. A spot-the-bug puzzle (`play/bugs.ts`) replaces one line of a DSA `source` and states what `call` returns before and after; `play.test.ts` runs both with `python3`. Changing an algorithm's source can move those line numbers.

## DB track (`src/db/`)

A SQL session (`sessions/sql.ts`) shows real SQL and adds `tables(input)`, the data the query runs on. `db.test.ts` loads those rows into SQLite and requires the query to return exactly the trace's final "Result" table, so queries need a deterministic `ORDER BY`. Steps follow logical clause order. Frames draw `tables`. Query problems state their `result`; schema problems give `ddl`, rows it `accepts`, statements it `rejects` and `plans` (the index `EXPLAIN QUERY PLAN` must name). Python sessions (`sessions/python.ts`) give a `call` that must return the "Result" rows. The same test checks both. Query problems have an editor (`db/run/`): sql.js in a Web Worker, stopped after 3 seconds, downloaded on first Run. It needs `'wasm-unsafe-eval'` in the CSP, and `vite preview` sends the headers from `vercel.json` so the browser tests run under them. Claims that differ between databases are listed in `docs/db-review.md`. `npm run test:dialects` (skipped by `npm test`) reruns the SQL and the behaviour claims on PostgreSQL and MySQL servers; see `db/dialect_check.py` for the ports and drivers. Mark a schema problem `sqliteOnly` if PostgreSQL rejects it. An open chapter needs a lesson with four `interview` questions, two sessions, two problems and a higher `OPEN.db`.

## LLD track (`src/lld/`)

Aimed at interview prep. Sessions show real Python (unlike HLD pseudocode) and use `scene()` (`sessions/scene.ts`) over `engine/recorder.ts`; boxes are objects, and status `absent` draws one that does not exist yet. A session needs a driver in `lld/python_check.py`: `lld.test.ts` runs the Python on many inputs and requires its output to equal the trace's final "Output" list. Question `code` must end in asserts, which the same test runs. An open chapter needs a lesson, two sessions, two questions and a higher `OPEN.lld` in `tracks/counts.ts`.

## Adding a DSA algorithm

1. Create it with `defineAlgorithm({...})`, with `fields`, `source` and `trace`.
2. Add it to `registry.ts`.
3. Add its id to one chapter's `algorithmIds`.
4. If it solves a LeetCode problem, set `leetcode: "<slug>"` and list the slug under that chapter in `problems.ts`.
5. Add a correctness test against a reference implementation, as the existing engine tests do.
6. Add a check to `engine/python_check.py`: `python.test.ts` runs every displayed `source` with `python3`, and fails for an algorithm without one.

## Provenance

The interaction model and chapter topic list were derived from cartesian.app (`EVIDENCE.md` and `evidence/`, kept locally and not committed). The HLD track is not derived from it. Code, lesson text, questions, summaries and visual design are original; do not copy prose or assets from that site.
