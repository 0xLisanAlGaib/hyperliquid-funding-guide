# AGENTS.md: Hyperliquid Funding Guide

Instructions for AI agents that need to **get funding-rate data from
Hyperliquid's public Info API**. Human docs: https://hl-funding.thally.app.
Independent guide, not affiliated with Hyperliquid. All facts below were
tested against the live API on 2026-12-04.

## The API in one paragraph

Every call is `POST https://api.hyperliquid.xyz/info` with header
`Content-Type: application/json` and a JSON body whose `type` field selects
the data. No API key, account, or wallet. Responses are JSON. Decimal values
are **strings**: convert with `Number()` before doing math.

## Tasks

| Goal | Body | Response shape | Full walkthrough |
| --- | --- | --- | --- |
| Current funding, price, open interest for every perp | `{"type":"metaAndAssetCtxs"}` | `[meta, ctxs]`; `meta.universe[i]` ↔ `ctxs[i]` | https://hl-funding.thally.app/quickstart.md |
| Hourly funding history for one coin | `{"type":"fundingHistory","coin":"ETH","startTime":<ms>}` (optional `endTime`) | `[{coin, fundingRate, premium, time}]`, oldest first | https://hl-funding.thally.app/guides/funding-monitor.md |
| Next predicted funding on Hyperliquid, Binance, Bybit | `{"type":"predictedFundings"}` | `[[coin, [[venue, {fundingRate, nextFundingTime, fundingIntervalHours} \| null], ...]], ...]` | https://hl-funding.thally.app/guides/funding-monitor.md |

Runnable Node.js 18+ scripts (no dependencies):
- https://raw.githubusercontent.com/0xLisanAlGaib/hyperliquid-funding-guide/main/examples/top-funding.mjs
- https://raw.githubusercontent.com/0xLisanAlGaib/hyperliquid-funding-guide/main/examples/funding-monitor.mjs
  (exports `getFundingHistory`, `summarize`, `compareVenues`; CLI: `node funding-monitor.mjs ETH 30`)

## Rules that prevent wrong answers

1. **Units.** `funding` / `fundingRate` on Hyperliquid is a decimal paid
   **every hour**. Annualized % = `rate * 24 * 365 * 100`. Positive means
   longs pay shorts.
2. **Base rate.** `0.0000125` (≈10.95% APR) is Hyperliquid's fixed interest
   component. Many markets sit exactly there; it is not missing data.
3. **Other venues settle on intervals.** For `predictedFundings`, divide each
   `fundingRate` by `fundingIntervalHours` before comparing venues. Intervals
   vary by coin (Binance and Bybit use 1, 4 or 8 hours; mostly 4), so never
   assume one. Skip `null` venue entries (that exchange doesn't list the coin)
   and entries without `fundingIntervalHours`.
4. **Which rate.** Current rate per market: `metaAndAssetCtxs` `funding`.
   Cross-venue comparison: `predictedFundings`. Rates actually paid:
   `fundingHistory`. The two live values can differ slightly; use one source
   per calculation.
5. **Pagination.** `fundingHistory` returns **at most 500 records** per call.
   If you get exactly 500, request again with `startTime = last.time + 1`
   until a page has fewer than 500.
6. **Time is milliseconds.** A `startTime` in seconds is accepted silently
   and returns data from May 2023. Use `Date.now() - days * 86_400_000`.
7. **Coin names** are case-sensitive with no suffix: `ETH`, not `eth` or
   `ETH-PERP`. Take names from `metaAndAssetCtxs` `universe[i].name`; skip
   entries with `isDelisted: true`.
8. **Open interest** is in coins. USD = `openInterest * markPx`.

## Verify your result

- `metaAndAssetCtxs`: `meta.universe.length === ctxs.length`.
- 30 days of `fundingHistory` = 720 records (two calls).
- Sanity anchor: a market at the base rate annualizes to 10.95%. If BTC or
  ETH shows ~1095% or ~0.1095%, the ×100 step is wrong. Small, one-sided
  markets can legitimately exceed several hundred percent.

## Errors

| Response | Cause | Fix |
| --- | --- | --- |
| `415 Expected request with Content-Type: application/json` | Missing header | Add the header |
| `422 Failed to deserialize the JSON body…` | Missing `startTime`, or sent as string | Send an integer in ms |
| `500` with body `null` | Unknown coin name | Use exact name from `universe` |
| `200 []` | Window shorter than one settlement | Use at least one hour |
| Throttled under load | 1200 weight/minute budget; most info calls cost 20, `fundingHistory` more per 20 records | Cache all-market calls; space out history pages |

## Read more programmatically

- Index: https://hl-funding.thally.app/llms.txt · full text: https://hl-funding.thally.app/llms-full.txt
- Any page as Markdown: append `.md` (e.g. https://hl-funding.thally.app/quickstart.md)
- OpenAPI (with real examples): https://hl-funding.thally.app/openapi.yaml
- Search: https://hl-funding.thally.app/api/search?q={query} · MCP: https://hl-funding.thally.app/api/mcp
- Official reference: https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint/perpetuals

---

## Editing these docs (for agents working in the repository)

- Pages are MDX in `src/content/`; every page needs `title` and
  `description` frontmatter and must be listed in `docs.json`.
- Site identity is `src/data/site.ts`; Thally Cloud settings override its
  name and description on the managed site.
- Files listed as framework-owned in `starter-release.json` are a generated
  runtime snapshot. Do not edit them; framework updates arrive as PRs.
- Run any example against the live API before publishing it, and update
  `lastVerified` on pages you re-check.
- Before pushing: `npm run check -- --ci`, `npm run typecheck`,
  `npm run runtime-sources:build && npm run check:agents`, `npm run build`.
- Never commit credentials.
