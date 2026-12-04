# Hyperliquid Funding Guide

An independent developer guide to reading Hyperliquid perpetual funding rates
from the public Info API, built and published with [Thally](https://thally.io).
Not affiliated with Hyperliquid.

- **Live site:** https://hl-funding.thally.app/
- **Pages:** [Introduction](src/content/introduction.mdx) ·
  [Quickstart](src/content/quickstart.mdx) ·
  [Build a funding monitor](src/content/guides/funding-monitor.mdx) ·
  API reference ([`openapi.yaml`](openapi.yaml))
- **Runnable examples:** [`examples/`](examples) (Node.js 18+, no dependencies)

```bash
node examples/top-funding.mjs
node examples/funding-monitor.mjs ETH 30
```

All examples were tested against the live API on 2026-12-04.

**AI agents:** start with [`AGENTS.md`](AGENTS.md), also served at https://hl-funding.thally.app/AGENTS.md.

## Work on the docs locally

```bash
npm install
npm run dev                               # http://localhost:3040
npx --yes @thallylabs/cli@latest check    # lint content and config
npm run build                             # production build
```

`npm run build` downloads fonts from Google Fonts, so it needs network access
to `fonts.googleapis.com`.

| Path | Purpose |
| --- | --- |
| `src/content/` | Pages (MDX) |
| `docs.json` | Tabs, sidebar, API reference source |
| `src/data/site.ts` | Site name, description, header links |
| `openapi.yaml` | Partial OpenAPI description of the three Info API request types used |
| `examples/` | The scripts shown in the docs, as files |

Pushing to the production branch publishes the site through Thally Cloud.
