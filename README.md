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

## Deploy (Cloudflare Workers)

1. Cloudflare dashboard → Workers & Pages → Create application → import `bengulapa/pinansyus` from GitHub.
2. Project name `pinansyus`, build command `npm run build`, deploy command `npx wrangler deploy`, production branch `main`.
3. Open the resulting `*.workers.dev` URL on your phone (Safari on iPhone, Chrome on Android) and use Add to Home Screen / Install app.
4. In the installed app, import your backup from Settings → Backup and restore. Data stays on that device, so export regularly. On a phone, **Share backup** sends it to apps such as Drive or Files as a `.txt` file containing the same JSON, which you can import again as it is.

Settings → Theme chooses a color (Ube or Green) and light, dark or the phone's setting. The choice stays on that device and isn't part of a backup.

`wrangler.jsonc` serves `dist` with the single-page-app fallback, and `public/_headers` sets caching.

## Data rules

- Amounts are integers scaled by 100 for every currency; `decimal_count` only affects display.
- Balances are the sum of active, confirmed transactions.
- Deletes are soft (`model_state = 2`).

MIT licensed.
