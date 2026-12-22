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

## Deploy (Cloudflare Pages)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick `bengulapa/pinansyus`.
2. Build command `npm run build`, output directory `dist`, production branch `main`.
3. Open the resulting `*.pages.dev` URL on your phone in Chrome and use Install app / Add to Home screen.
4. Import your backup in the Backup tab. Data stays in that device's browser, so export regularly.

`public/_redirects` provides the single-page-app fallback.

## Data rules

- Amounts are integers scaled by 100 for every currency; `decimal_count` only affects display.
- Balances are the sum of active, confirmed transactions.
- Deletes are soft (`model_state = 2`).

MIT licensed.
