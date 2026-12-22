# Pinansyus

A local-first personal expense tracker (PWA), inspired by Financius. It can import and export Financius v9 JSON backups losslessly.

## Privacy

- All data lives in your browser's IndexedDB. Nothing is sent to any server.
- Real backups are never committed: `*.json` is gitignored except `fixtures/synthetic-v9.json`, which is entirely fake.
- Keep your backup files on your own devices.

## Development

```
npm install
npm run dev
npm test
```

Deploy: Cloudflare Pages, build command `npm run build`, output directory `dist`.

## Data rules

- Amounts are integers scaled by 100 for every currency; `decimal_count` only affects display.
- Balances are the sum of active, confirmed transactions.
- Deletes are soft (`model_state = 2`).

MIT licensed.
