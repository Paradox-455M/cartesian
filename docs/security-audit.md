# Security audit, December 2026

The app is client-only: no backend, accounts, cookies or user-supplied HTML.
The audit covered the source, dependencies, the public repository and its settings.

## Findings

| Severity | Finding | Status |
| --- | --- | --- |
| Medium | Saved progress was trusted as is. A non-string date made every visit render a blank page | Fixed: `parseProgress` keeps only `slug → YYYY-MM-DD` entries |
| Low | A render or download failure blanked the whole app | Fixed: error boundary and a reload message |
| Low | No content security policy or other security headers | Fixed in `vercel.json` (applies once deployed on Vercel) |
| Low | Fonts were loaded from Google, a third-party, render-blocking request | Fixed: fonts are self-hosted |
| Low | Dependabot updates were off | Fixed: `.github/dependabot.yml`, alerts and security updates |
| Low (privacy) | The first commit's author email contains the machine's hostname | Later commits use the GitHub noreply address. The first is unchanged |

## Checked, no change needed

- `npm audit`: no known vulnerabilities at the time of the audit.
- No secrets or tokens in the published files.
- External links that open a new tab use `rel="noreferrer"`.
- `MermaidView` sets `innerHTML` only from the diagram files built into the app, which
  `npm run diagrams` draws with `securityLevel: "strict"`.
- Hash routes are matched by strict patterns.
- Editable inputs are limited in length and range, so a trace cannot grow without bound.

## Notes

- The four moderate `npm audit` findings (`glob` and `minimatch`, via `vite-plugin-pwa`) are gone:
  the plugin was replaced by `src/offline/sw.js`. `npm audit` reports none.
- The service worker caches same-origin files only, and pages are fetched from the network first.
- `style-src` allows `'unsafe-inline'` because the SVG diagrams carry their own `<style>`.
- Vercel Web Analytics (`components/PageViews.tsx`) is served from the site's own `/_vercel/`
  path, so the policy is unchanged. It reports the page visited, not progress or typed input.
- A new third-party script, font or API must be added to the policy in `vercel.json`, or the browser
  will block it.
- The SQL editor on database query problems added `'wasm-unsafe-eval'` to `script-src`, which lets
  the page compile WebAssembly (SQLite). It does not allow `eval` of JavaScript. Typed SQL runs on
  an in-memory database in a Web Worker on the learner's own machine and is not stored or sent.
