# Contributing

## Setup

Requires Node.js 22.12+ or 24+.

```
npm install
npm run dev
```

## Before opening a pull request

```
npm run lint
npm test
npm run build   # also the only type check
```

There is no CI workflow in this repository that runs these for you. `npm run preview` serves the built app, which is the way to try the service worker and offline behaviour.

## Conventions

- Branches: `feature/`, `fix/` or `release/` prefix.
- Commits: [Conventional Commits](https://www.conventionalcommits.org).
- **The repository is public.** Never commit real financial data, including backups or screenshots that show it. Use synthetic test data.

[AGENTS.md](AGENTS.md) has the data rules, UI conventions and how to run a single test. See also [Architecture](docs/ARCHITECTURE.md), [Backup format](docs/BACKUP_FORMAT.md) and the [Design system](DESIGN.md).

Update the docs in the same change when behaviour, data rules or visual tokens change.
