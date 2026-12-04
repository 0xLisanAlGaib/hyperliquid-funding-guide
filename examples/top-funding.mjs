// top-funding.mjs
// Prints the 10 Hyperliquid perps with the highest annualized funding rate.
// Requires Node.js 18+ (built-in fetch). No API key, no dependencies.
// Run: node top-funding.mjs

const API_URL = 'https://api.hyperliquid.xyz/info';
const MIN_OPEN_INTEREST_USD = 1_000_000; // skip thin markets where funding is noisy

const res = await fetch(API_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ type: 'metaAndAssetCtxs' }),
});
if (!res.ok) {
  throw new Error(`Hyperliquid API returned ${res.status}: ${await res.text()}`);
}

// The response is a two-element array: [meta, assetContexts].
// meta.universe[i] and assetContexts[i] describe the same market.
const [meta, assetCtxs] = await res.json();

const rows = meta.universe
  .map((asset, i) => {
    const ctx = assetCtxs[i];
    const hourly = Number(ctx.funding); // decimal rate paid every hour
    return {
      coin: asset.name,
      delisted: asset.isDelisted === true,
      hourlyPct: hourly * 100,
      aprPct: hourly * 24 * 365 * 100,
      openInterestUsd: Number(ctx.openInterest) * Number(ctx.markPx),
    };
  })
  .filter((r) => !r.delisted && r.openInterestUsd >= MIN_OPEN_INTEREST_USD)
  .sort((a, b) => b.aprPct - a.aprPct || b.openInterestUsd - a.openInterestUsd) // ties: larger market first
  .slice(0, 10);

console.table(
  rows.map((r) => ({
    coin: r.coin,
    'hourly %': r.hourlyPct.toFixed(5),
    'APR %': r.aprPct.toFixed(2),
    'open interest ($M)': (r.openInterestUsd / 1e6).toFixed(1),
  })),
);
