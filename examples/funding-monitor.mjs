// funding-monitor.mjs
// Summarizes a coin's funding history on Hyperliquid and compares the current
// Hyperliquid rate with Binance and Bybit, normalized to an hourly rate.
// Requires Node.js 18+. No API key, no dependencies.
// Run: node funding-monitor.mjs ETH 30   (coin, days of history)

const API_URL = 'https://api.hyperliquid.xyz/info';
const HOURS_PER_YEAR = 24 * 365;
const PAGE_LIMIT = 500; // fundingHistory returns at most 500 rows per call

async function info(body) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status === 500 && text === 'null' && body.coin) {
    throw new Error(`Unknown coin "${body.coin}". Use the exact name from metaAndAssetCtxs, e.g. ETH (not eth or ETH-PERP).`);
  }
  if (!res.ok) {
    throw new Error(`${body.type} failed with ${res.status}: ${text}`);
  }
  return JSON.parse(text);
}

// Fetch every hourly funding record between startTime and now.
// One call returns at most 500 rows, so page forward from the last timestamp.
export async function getFundingHistory(coin, startTime) {
  const all = [];
  let cursor = startTime;
  while (true) {
    const page = await info({ type: 'fundingHistory', coin, startTime: cursor });
    all.push(...page);
    if (page.length < PAGE_LIMIT) break;
    cursor = page[page.length - 1].time + 1; // startTime is inclusive
  }
  return all;
}

export function summarize(history) {
  const rates = history.map((h) => Number(h.fundingRate));
  const mean = rates.reduce((sum, r) => sum + r, 0) / rates.length;
  return {
    hours: rates.length,
    meanHourlyPct: mean * 100,
    meanAprPct: mean * HOURS_PER_YEAR * 100,
    positiveShare: rates.filter((r) => r > 0).length / rates.length,
  };
}

// predictedFundings returns [coin, [[venue, {fundingRate, nextFundingTime,
// fundingIntervalHours} | null], ...]]. Venues settle on different intervals
// (Hyperliquid every hour, Binance and Bybit every 1, 4 or 8 hours depending
// on the coin), so divide by the interval before comparing.
export async function compareVenues(coin) {
  const all = await info({ type: 'predictedFundings' });
  const entry = all.find(([name]) => name === coin);
  if (!entry) return null;
  const out = {};
  for (const [venue, data] of entry[1]) {
    // Skip venues that don't list the coin (null) or don't report an interval.
    if (!data || !data.fundingIntervalHours) continue;
    out[venue] = (Number(data.fundingRate) / data.fundingIntervalHours) * HOURS_PER_YEAR * 100;
  }
  return out; // annualized %, per venue
}

async function main() {
  const coin = process.argv[2] ?? 'ETH';
  const days = Number(process.argv[3] ?? 30);
  const startTime = Date.now() - days * 24 * 60 * 60 * 1000;

  const history = await getFundingHistory(coin, startTime);
  if (history.length === 0) {
    console.log(`No funding records for ${coin} in the last ${days} days.`);
    return;
  }
  const s = summarize(history);
  console.log(`${coin}: last ${days} days (${s.hours} hourly payments)`);
  console.log(`  mean hourly rate : ${s.meanHourlyPct.toFixed(5)} %`);
  console.log(`  mean APR         : ${s.meanAprPct.toFixed(2)} %`);
  console.log(`  hours longs paid : ${(s.positiveShare * 100).toFixed(0)} %`);

  const venues = await compareVenues(coin);
  if (venues) {
    console.log('Predicted next funding, annualized:');
    for (const [venue, apr] of Object.entries(venues)) {
      console.log(`  ${venue.padEnd(10)} ${apr.toFixed(2)} %`);
    }
  }
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('funding-monitor.mjs')) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
