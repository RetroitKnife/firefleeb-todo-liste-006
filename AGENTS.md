# AGENTS.md

Single-page to-do app written as a hiring test task for FireFleeb (task 006, "Todo-Liste").
Vanilla HTML, CSS and JavaScript. The absence of frameworks, libraries and a build step is a
graded requirement, not an accident of scope.

## Commands

Run from the repo root.

- Serve: `python3 -m http.server 8000` → http://localhost:8000
- Test, all: `node --test`
- Test, one file: `node --test tests/store.test.js`

No build, lint or install step exists. `package.json` carries `"type": "module"` so Node can
import the browser modules directly; it must stay dependency-free, so `npm install` never
becomes necessary. If a task appears to need a package, stop and ask.

Serve over HTTP. Opening `index.html` via `file://` breaks ES module imports (CORS) and gives
`localStorage` a different origin, which fails in a way that looks like an application bug.

## Layout

| Path | Role |
|---|---|
| `index.html` | Semantic markup only: `header`/`main`/`section`/`ul`/`li`. No inline styles or scripts. |
| `css/styles.css` | The only stylesheet. Custom properties for theming, flex/grid layout, mobile-first. |
| `js/store.js` | State and persistence: add, toggle, remove, filter, sort. No DOM access. |
| `js/ui.js` | Rendering and event wiring; calls into the store, never mutates state directly. |
| `js/main.js` | Entry point: load state, wire events, first render, theme init. |
| `tests/store.test.js` | Unit tests against `store.js` only. |

Dependency direction is one-way: `main` → `ui` → `store`. `store.js` stays importable from Node
with no DOM shim — that is why it never touches `document`, `window` or `localStorage` directly;
storage access is injected or read behind a small function so tests can supply a fake.

## Requirements that come from the task PDF

1. Add — input field plus button; empty or whitespace-only input never creates an entry.
2. List — every entry shows its text and two actions: "Erledigen" and "Löschen".
3. Complete — marked visually (strikethrough), optionally moved into a separate done section.
4. Delete — removes the entry permanently.
5. Persistence — `localStorage`, surviving reloads.

Explicitly required: no CSS framework, no JS libraries, DOM APIs only, modular JavaScript
(ES modules), real error handling (inline messages or alerts, not silent failure), and a layout
that works on desktop and mobile.

Optional extras — filter/sort, drag & drop, light/dark theming, unit tests — only after the five
core requirements are implemented and verified. Drag & drop is deliberately out of scope unless
explicitly requested; it conflicts with sort ordering.

## Rules for changes

- One logical change per commit, Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`), signed.
- Never commit `node_modules/`, editor or OS files, or anything under `.worktrees/`.
- The persisted shape in `localStorage` is a contract with browsers that already hold old data:
  any change to it needs a read-time migration or a version check, never a silent reset.
- "Done" includes the keyboard and screen-reader path: every control reachable by Tab, visible
  focus state, errors announced via an `aria-live` region. A control that is icon-only needs a real
  accessible name (`aria-label`, or `.visually-hidden` text inside its label); visible text is
  preferred wherever there is room.
- UI strings are German (the audience is a German employer); code, comments, commits and docs are
  English.
- The 200-character cap exists twice on purpose: `maxlength` on the input stops typing at the
  limit, the store check still rejects anything that bypasses the field (paste scripts, tests,
  console). Keep both; neither is redundant.
- Comment the why, not the what. No comment that restates the line beneath it.
