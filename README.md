# Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Rodrigo18f/makefun-token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![reward](https://make.fun/badge/token-radar-01/Rodrigo18f/makefun-token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

A static, offline DefiLlama radar covering all 40 official watchlist protocols plus additional candidates from the sealed competition snapshot. The board ranks by hypothetical circulating launch value. The farm sort orders the same candidates by estimated operational friction and preserves their value ranks.

## Run locally

Requires Node.js 22.18 or newer. Use the snapshot from the official competition kit.

```sh
node main.ts --input ../token-radar-01-kit/input/snapshot.json --output out
```

Open `out/dashboard/index.html` directly in a browser. Keep `out/data.js` beside the dashboard directory. The same command emits the machine-readable board, the three screenshots, and the official dossier. The grader supplies `/input/snapshot.json` and `/output` by default.

## Method

- Valuation is TVL times a pooled circulating market-cap / TVL multiple, adjusted for 7-day TVL change and time tracked. Category peer estimates are shrunk toward the global estimate with an eight-peer prior. The scenarios use peer quartiles and widen when growth or listing age is missing.
- The sealed watchlist is authoritative for coverage. Additional candidates pass a conservative screen for token identifiers, reported market cap and derivative product names or categories. Parent links are absent from the snapshot, so expanded candidates carry a verification flag.
- Farm readiness uses route-specific friction and penalties for missing data, short listing history and steep TVL drawdown. Plans include a budget, time assumption and exit check. The snapshot contains no verified incentive or eligibility data. Confirm terms before taking any funded action.

Data cutoff: 2026-11-14 UTC. Age is time tracked by DefiLlama. A conditional valuation does not estimate when or whether a launch occurs.
