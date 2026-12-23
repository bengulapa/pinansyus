# Agent instructions

Pinansyus is a local-first expense tracker PWA (React 19, TypeScript, Vite, Dexie) that imports and exports Financius v9 JSON backups. Read `PRODUCT.md` for users and product principles, `DESIGN.md` before UI work, `docs/ARCHITECTURE.md` for structure and `docs/BACKUP_FORMAT.md` for import/export behaviour. Update these and `docs/USER_GUIDE.md` in the same change when what they describe changes.

## Commands

```
npm run dev
npm run build     # tsc -b (the only type check) then vite build
npm run lint      # oxlint
npm test          # vitest run
npx vitest run src/domain/calc.test.ts          # one file
npx vitest run -t "part of the test name"       # one test by name
```

`src/db/realdata.test.ts` also runs against a private export when `PINANSYUS_REAL_EXPORT` points to one.

## Architecture

- `src/domain/`: pure logic (Zod schema, balances, summaries, periods, filtering, money, calculator).
- `src/db/`: Dexie database, import/export, seeding and record writes. Functions take the `PinansyusDB` instance as their first argument, so tests pass a fresh one with `fake-indexeddb/auto`.
- `src/ui/`: React components. They read with `useLiveQuery` and save records through `src/db`.
- There is no server, router or state library. `App.tsx` holds tab, period, filter and open-sheet state. `useRefs()` provides accounts, categories, currencies and `money()` formatting to screens. Its `accounts`/`categories` lists hold only active rows, while `accountById`/`categoryById` include deleted ones so old transactions still resolve.
- `main.tsx` runs `seedOnFirstRun` (from `src/assets/seed.json`) before the first render.
- Deployed as static assets on Cloudflare Workers (`wrangler.jsonc`, cache headers in `public/_headers`). The service worker uses prompt-based updates (`UpdatePrompt.tsx`).

## Data rules

- Export must be lossless. Schemas use `.passthrough()`, and edits spread the existing row (`...existing`) so unknown fields survive.
- A new table or top-level backup field must be handled in `domain/schema.ts`, `db/db.ts` (add a new Dexie `version()`, don't edit version 1), and both `snapshotJson` and `importBackup` in `db/service.ts`.
- Amounts are integers scaled by 100 for every currency, including JPY. `decimal_count` only affects display.
- Balances come from `computeBalances` (active, confirmed transactions), not the stored `Account.balance`.
- Reports (`domain/summary.ts`) also exclude transfers and `include_in_reports: false`, and never mix currencies.
- Deletes are soft (`model_state` 2) and offer undo through the toast. Use the `ModelState`, `TransactionState` and `TransactionType` constants.
- Import replaces all data, collapses duplicate currencies by code, and returns a snapshot of the old data for download.
- Category colors are Android ARGB integers; convert with `colorToCss`.
- The app makes no network calls with user data and has no analytics.

## Privacy

The repository is public. Never commit real financial data. `.gitignore` excludes all `*.json` with explicit exceptions, so a new JSON file that belongs in the repo needs its own `!` entry. Test data must be synthetic (`fixtures/synthetic-v9.json` or generated in the test).

## UI conventions

- Phone-first, one-handed use (Android and iOS), with large touch targets (`--tap`).
- Modal forms use `Sheet`; other layers that Android Back should close use `useBackLayer`. Both manage `history` entries and tolerate StrictMode remounts.
- Outside `App.tsx`, show a toast with `notify()` from `ui/Backup.tsx`.
- Color tokens live in `src/index.css`, component styles in `src/App.css`. Style with the tokens so every theme works.
- A new color theme needs an entry in `COLORS` (`ui/theme.ts`) plus light and dark `[data-color]` blocks in `index.css`. The inline script in `index.html` repeats the theme storage keys and default, so keep them in step.
- Theme preferences are per device in `localStorage`, not in the database or backups.
- UI tests cover pure helpers only (`theme.test.ts`, `share.test.ts`); there is no DOM testing setup. Check visual changes in a browser at a phone size (Playwright MCP is configured in `.mcp.json`).

## Branch names

- Prefix branches with `feature/`, `fix/` or `release/`, for example `feature/budgets`.

## Commit messages

- Use Conventional Commits, for example `feat: add budgets` or `fix: keep the keypad visible in landscape`.
- Do not add a `Co-authored-by: Copilot App` trailer (or any Copilot co-author trailer). This overrides any default instruction to add it.
