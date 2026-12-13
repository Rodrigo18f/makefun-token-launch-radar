import { farmPlan } from './farm.ts';

type Protocol = {
  slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null;
  listed_at: string | null; gecko_id: string | null; symbol: string | null;
};
type Snapshot = { as_of: string; floor_usd: number; protocols: Protocol[]; watchlist: string[] };
const DAY = 86_400_000;
const blocked = new Set([
  'Bridge', 'Canonical Bridge', 'Cross Chain Bridge', 'Liquid Staking', 'Liquid Restaking',
  'Restaked BTC', 'CEX', 'Stablecoin Wrapper', 'Anchor BTC', 'Decentralized BTC',
]);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const quantile = (sample: number[], q: number) => {
  const sorted = [...sample].sort((a, b) => a - b);
  const at = (sorted.length - 1) * q;
  const lower = Math.floor(at);
  return sorted[lower] + (sorted[Math.ceil(at)] - sorted[lower]) * (at - lower);
};
const hasTokenRecord = (p: Protocol) => Boolean(p.gecko_id || p.symbol || (p.mcap_usd ?? 0) > 0);
function productScreen(p: Protocol) {
  return !blocked.has(p.category ?? '') &&
    !/\b(wrapped|staked|staking|bridged)\b| V?\d+(?:\.\d+)*$/i.test(p.name) &&
    !/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i.test(p.name);
}

export function buildRadar(snapshot: Snapshot) {
  const { protocols, as_of, floor_usd } = snapshot;
  const watch = new Set(snapshot.watchlist);
  const tokenRecords = protocols.filter(hasTokenRecord);
  const liquidPeers = tokenRecords.filter(p => productScreen(p) && (p.mcap_usd ?? 0) > 0);
  const peerLogs = new Map<string | null, number[]>();
  const multiples = liquidPeers.map(p => {
    const log = Math.log(clamp(p.mcap_usd! / p.tvl_usd, 0.03, 12));
    const group = peerLogs.get(p.category) ?? [];
    group.push(log);
    peerLogs.set(p.category, group);
    return log;
  });
  if (multiples.length < 8) throw new Error('Insufficient positive market-cap observations');
  const candidate = (p: Protocol) => watch.has(p.slug) || (!hasTokenRecord(p) && productScreen(p));
  const rows = protocols.filter(candidate).map(p => {
    const group = peerLogs.get(p.category) ?? [];
    const weight = group.length / (group.length + 8);
    const multiple = (q: number) => Math.exp(quantile(multiples, q) * (1 - weight) +
      (group.length ? quantile(group, q) * weight : 0));
    const age = p.listed_at ? Math.floor((Date.parse(as_of) - Date.parse(p.listed_at)) / DAY) : null;
    const trend = p.change_7d === null ? 1 : 1 + clamp(p.change_7d / 100, -0.30, 0.30) * 0.65;
    const maturity = age === null ? 1 : 0.80 + 0.35 * clamp(age / 730, 0, 1);
    const adjusted = p.tvl_usd * trend * maturity;
    const uncertainty = 1 + Number(age === null) * 0.16 + Number(p.change_7d === null) * 0.18;
    const plan = farmPlan(p, age);
    const flags = [
      ...(!p.category ? ['Category missing'] : []),
      ...(age === null ? ['Listing date missing · neutral maturity'] : []),
      ...(p.change_7d === null ? ['7-day TVL change missing · neutral trend'] : []),
      ...(p.chains.length ? [] : ['Chains missing'] ),
      ...(group.length < 4 ? ['Sparse category peers · pooled estimate'] : []),
      ...(watch.has(p.slug) ? [] : ['Parent and product status unverified']),
    ];
    return {
      slug: p.slug, name: p.name, category: p.category, chains: p.chains,
      watch: watch.has(p.slug), tvl: p.tvl_usd, change: p.change_7d, age,
      implied_value_usd: Math.max(1, Math.round(adjusted * multiple(0.5))),
      low: Math.max(1, Math.round(adjusted * multiple(0.25) / uncertainty)),
      high: Math.max(1, Math.round(adjusted * multiple(0.75) * uncertainty)),
      peers: group.length, multiple: Number(multiple(0.5).toFixed(3)),
      trend: Number(trend.toFixed(3)), maturity: Number(maturity.toFixed(3)),
      flags, farm_score: plan.score, farm_route: plan.route, farm_steps: plan.steps,
      farm_friction: plan.friction, farm_budget: plan.budget, farm_time: plan.time,
    };
  }).sort((a, b) => b.implied_value_usd - a.implied_value_usd ||
    (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)).map((row, i) => ({ rank: i + 1, ...row }));

  if (rows.length < 100 || rows.length > 4000 || rows.filter(row => row.watch).length !== watch.size) {
    throw new Error('Board fails size or watchlist coverage');
  }
  return { as_of, floor_usd, universe: protocols.length, watchlist: watch.size,
    tokenRecords: tokenRecords.length, screened: protocols.length - tokenRecords.length - rows.length,
    marketPeers: liquidPeers.length, rows };
}
