# Architecture

Pinansyus is a local-first expense tracker that runs entirely in the browser as an installable PWA. There is no application server: the host only serves static files, and all data lives in IndexedDB on the device.

See also the [user guide](USER_GUIDE.md), [backup format](BACKUP_FORMAT.md), [PRODUCT.md](../PRODUCT.md) (users and principles), [DESIGN.md](../DESIGN.md) (visual system) and [AGENTS.md](../AGENTS.md) (contributor rules).

## Libraries

The repository does not record why each library was chosen. The "Why it fits" column is inferred from how the code uses it and from the product's constraints (local-first, private, phone-first, lossless backups).

### Runtime

| Library | What it does | Why it fits |
|---|---|---|
| [React](https://react.dev) 19 (`react`, `react-dom`) | Builds the UI from components. | Screens are small, state-driven views; React's own hooks are enough, so no state library is needed. |
| [Dexie](https://dexie.org) | A friendlier API over IndexedDB, with indexes, transactions and versioned schemas. | IndexedDB is the only store for user records. Import replaces them in one transaction, so a failure leaves the old data intact. |
| `dexie-react-hooks` | `useLiveQuery` re-runs a query and re-renders when the data changes. | The database doubles as the app's data state, so screens never need manual refreshing. |
| [Zod](https://zod.dev) 4 | Validates data at runtime and derives TypeScript types from the schema. | Backup files are untrusted input. `.passthrough()` keeps unknown fields so export stays lossless. |
| `@fontsource-variable/manrope` | Ships the Manrope variable font with the app. | No font CDN request, and the font works offline. |

### Build, test and deploy

| Tool | What it does | Why it fits |
|---|---|---|
| [Vite](https://vite.dev) 8 + `@vitejs/plugin-react` | Dev server and production bundler with React support. | Produces the static `dist` folder that is deployed. |
| [TypeScript](https://www.typescriptlang.org) | Static typing. `tsc -b` in `npm run build` is the only type check. | Keeps the backup record shapes consistent from import to UI. |
| `vite-plugin-pwa` | Generates the web manifest and a Workbox service worker. | Makes the app installable and usable offline, with updates the user accepts. |
| [Vitest](https://vitest.dev) | Test runner that shares Vite's configuration. | No separate test build setup. |
| `fake-indexeddb` | An in-memory IndexedDB for Node. | Database code is tested without a browser. |
| [Oxlint](https://oxc.rs) | Linter (`npm run lint`). | Fast, with little configuration. |
| Wrangler (run with `npx`, not a dependency) | Deploys to Cloudflare Workers. | Serves the static build with no server code. |

### Not used

There is no router, state management library, UI component kit or chart library. Tabs and sheets are React state, charts are hand-written SVG in `src/ui/Charts.tsx`, and styling is plain CSS with custom properties.

## System overview

```mermaid
flowchart LR
  CF["Cloudflare Workers<br/>static assets only"]
  subgraph Device["Phone or desktop browser"]
    SW["Service worker<br/>offline cache"]
    App["React app"]
    DB[("IndexedDB")]
    LS[("localStorage<br/>theme only")]
    App <--> DB
    App <--> LS
  end
  File["Backup file<br/>.json or .txt"]
  CF -- "app files and updates" --> SW
  SW --> App
  File -- "import" --> App
  App -- "export or share" --> File
```

User data leaves the device only when the user exports or shares a backup.

## Code layers

```mermaid
flowchart TD
  main["main.tsx<br/>theme, seed, render"] --> app["App.tsx<br/>tab, period, filter, open sheet"]
  main --> db
  app --> ui["src/ui<br/>React components"]
  ui -- "reads and writes" --> db["src/db<br/>Dexie, import/export, seeding"]
  ui --> domain["src/domain<br/>schema and pure logic"]
  db --> domain
  db --> idb[("IndexedDB")]
```

| Layer | Contents | Rule |
|---|---|---|
| `src/domain` | Zod schema, balances, summaries, periods, filtering, money, calculator, colors, pairing codes | Pure functions with no database or React code. |
| `src/db` | Database definition, record writes, import/export, merge, seeding | Functions take the database instance as their first argument, so tests pass a fresh one. |
| `src/sync` | Direct phone-to-phone sync over a WebRTC data channel | No server and no STUN/TURN: pairing codes are copied between phones by hand and the phones connect over the local network. Each side sends its backup in chunks and merges the other's with `mergeBackup`. |
| `src/ui` | Screens, forms, sheets, charts, themes | Reads with `useLiveQuery`; records are saved through `src/db`. |

## Data model

The tables mirror the Financius v9 backup format. Only key fields are shown.

```mermaid
erDiagram
  CURRENCY ||--o{ ACCOUNT : "code"
  ACCOUNT |o--o{ TRANSACTION : "from"
  ACCOUNT |o--o{ TRANSACTION : "to"
  CATEGORY |o--o{ TRANSACTION : "classifies"
  TAG }o--o{ TRANSACTION : "tag_ids"

  CURRENCY {
    string id PK
    string code
    int decimal_count
  }
  ACCOUNT {
    string id PK
    string currency_code
    boolean include_in_totals
    int model_state
  }
  CATEGORY {
    string id PK
    int transaction_type
    int color
  }
  TRANSACTION {
    string id PK
    int transaction_type
    int amount
    int date
    int transaction_state
    boolean include_in_reports
    int model_state
  }
  TAG {
    string id PK
    string title
  }
```

A sixth table, `meta`, holds app bookkeeping (last export, default currency, seed flag) and the imported file's unknown top-level keys. Only those keys are written to backups.

| Field | Values |
|---|---|
| `transaction_type` | 1 expense, 2 income, 3 transfer |
| `transaction_state` | 1 confirmed, 2 pending |
| `model_state` | 1 active, 2 deleted (soft delete, so undo is possible) |
| `amount` | Integer scaled by 100 for every currency |

Balances are computed from active, confirmed transactions (`domain/balances.ts`), not from the stored `Account.balance`. Net worth (`domain/networth.ts`) splits accounts included in totals into assets and debts, per currency. Reports (`domain/summary.ts`) also leave out transfers and transactions excluded from reports, and never mix currencies.

## Key flows

### Saving a transaction

```mermaid
sequenceDiagram
  actor User
  participant Form as TransactionForm
  participant Tx as db/transactions
  participant IDB as IndexedDB
  participant Screens as Screens (useLiveQuery)
  User->>Form: enter amount and details, Save
  Form->>Tx: saveTransaction(db, input)
  Tx->>Tx: validate input
  Tx->>IDB: read existing row (when editing)
  Tx->>IDB: put merged row
  IDB-->>Screens: data changed
  Screens-->>User: lists, balances and charts update
```

Edits spread the existing row first, so fields the app does not know about survive.

### Importing a backup

```mermaid
sequenceDiagram
  actor User
  participant UI as ui/Backup
  participant Svc as db/service
  participant Dom as domain/backup
  participant IDB as IndexedDB
  User->>UI: pick a file (confirm if data exists)
  UI->>Svc: importBackup(db, json)
  Svc->>Dom: parseBackup(json)
  Dom-->>Svc: validated data, merged currencies
  Svc->>IDB: read snapshot of current data
  Svc->>IDB: clear and bulk add in one transaction
  Svc-->>UI: report and snapshot
  UI->>IDB: add missing default currencies and categories
  UI-->>User: download snapshot, show result
```

An invalid file fails validation before anything is changed.

### Updating the app

```mermaid
flowchart LR
  A["Hourly, or when the app<br/>becomes visible"] --> B{"New service<br/>worker?"}
  B -- no --> A
  B -- yes --> C["'A new version is ready' bar"]
  C -- "user taps Update" --> D["Activate and reload"]
```

The app never applies an update while it is running without the user tapping Update, so a reload does not interrupt data entry.

## Platform behaviour

- **First run:** `seedOnFirstRun` adds stock currencies and categories from `src/assets/seed.json`, plus starter accounts on an empty install.
- **Persistence:** the app asks the browser not to evict its database (`navigator.storage.persist()`). The browser may refuse, so regular exports still matter.
- **Back button:** sheets and layers push a `history` entry (`Sheet`, `useBackLayer`), so Android Back closes them instead of leaving the app.
- **Themes:** CSS custom properties switched by `data-theme` and `data-color`. An inline script in `index.html` applies the saved choice before first paint.
- **Sharing:** phones that support it use the share sheet, sending the JSON as a `.txt` file because browsers do not allow sharing `.json`. Elsewhere the file downloads.
- **Caching:** `public/_headers` stops `sw.js`, `index.html` and the manifest from being served stale.
