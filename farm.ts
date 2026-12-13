type Route = { title: string; action: string; exit: string; friction: number; budget: string; time: string };
const routes: Record<string, Route> = {
  lending: { title: 'Supply only', action: 'If terms allow, supply a small supported stablecoin to an unlevered market. Record share tokens and utilization. Skip collateral and borrowing.', exit: 'Preview and test a tiny withdrawal. Pause when utilization leaves insufficient cash or oracle alerts appear.', friction: 20, budget: '$25–100 principal + gas', time: '20–35 min' },
  collateral: { title: 'Simulate a collateral position', action: 'Inspect accepted collateral, minimum debt, stability fees and liquidation thresholds. Paper-test a collateral price decline and use a quote preview before depositing.', exit: 'Verify the route to acquire repayment assets, close debt and withdraw collateral. Leave the position unfunded if any step or fee is unclear.', friction: 38, budget: '$0 simulation', time: '25–40 min' },
  swap: { title: 'Small spot round trip', action: 'Quote a small spot swap between liquid assets. Compare net output with a reference quote and set a minimum received amount. Avoid LP exposure for the first test.', exit: 'Quote the reverse swap and record both spreads. Leave no idle approval or liquidity position.', friction: 18, budget: '$10–50 principal + gas/slippage', time: '15–25 min' },
  vault: { title: 'Vault deposit and exit', action: 'Inspect underlying markets, guardian powers and share accounting. If open and eligible, use the deposit preview and test the smallest viable allocation.', exit: 'Check withdrawal liquidity and queue timing. Test redemption before increasing size and stop on opaque exposures.', friction: 31, budget: '$25–100 principal + gas', time: '25–45 min' },
  curator: { title: 'Allocator diligence', action: 'Find a vault the curator actually manages on the host lending app. Compare market caps, concentration and share liquidity. Consider a minimum deposit only if open.', exit: 'Use the host app to test exit and read any withdrawal queue. Revoke allowance after exit.', friction: 39, budget: '$0 review; optional principal + gas', time: '30–45 min' },
  restricted: { title: 'Eligibility review', action: 'Read investor eligibility, jurisdiction, minimum size and redemption terms. Stop before supplying identity or funds if access or custody is unclear.', exit: 'Track issuer updates and verify whether a public redemption route exists before considering a position.', friction: 54, budget: '$0 review', time: '20–40 min' },
  derivatives: { title: 'Paper test first', action: 'Read margin rules, funding, settlement asset and liquidation terms. Compare paper quotes over a funding interval and leave leverage off.', exit: 'Track whether funding or borrow costs dominate any stated incentives. Close the paper position and reassess.', friction: 44, budget: '$0 paper test', time: '25–45 min' },
  infrastructure: { title: 'Observe the network', action: 'Verify what a user can actually do on the network and whether a test environment or faucet is offered. Rehearse the flow before paying fees.', exit: 'Record confirmation time and recovery requirements. Stop if the only available path requires a mainnet bridge or irreversible commitment.', friction: 37, budget: '$0 observation', time: '20–35 min' },
  governance: { title: 'Review eligibility rules', action: 'Inspect public proposals or campaign terms and confirm which actions count. Avoid locking funds while unlock dates or reward terms are unclear.', exit: 'Bookmark the official notice and schedule a review when the campaign opens or the terms change.', friction: 32, budget: '$0 review', time: '15–30 min' },
  research: { title: 'Research before funding', action: 'Locate a documented user action and verify permissions, fees and exit. Rehearse the path without signing until the product is identified.', exit: 'Log the blocker and revisit after the project publishes a usable route or documentation.', friction: 49, budget: '$0 review', time: '15–30 min' },
};
const categories: Record<string, string> = {
  Lending: 'lending', CDP: 'collateral', Dexs: 'swap', RWA: 'restricted', CeDeFi: 'restricted',
  Yield: 'vault', 'Yield Aggregator': 'vault', 'Onchain Capital Allocator': 'vault',
  'Liquidity Manager': 'vault', 'Collateral Markets': 'vault', 'Stablecoin Wrapper': 'vault',
  'Risk Curators': 'curator', 'Basis Trading': 'derivatives', Derivatives: 'derivatives',
  Options: 'derivatives', Chain: 'infrastructure', Payments: 'infrastructure',
  Restaking: 'governance', 'Staking Pool': 'governance', 'Governance Incentives': 'governance',
};

export function farmPlan(p: { name: string; category: string | null; chains: string[]; change_7d: number | null }, age: number | null) {
  const route = routes[categories[p.category ?? ''] ?? 'research'];
  const networks = p.chains.length ? p.chains.slice(0, 4).join(', ') : 'unreported network';
  const recent = age !== null && age < 90 ? 8 : 0;
  const momentumRisk = p.change_7d === null ? 8 : p.change_7d < -15 ? 12 : 0;
  const missing = Number(age === null) * 5 + Number(p.chains.length === 0) * 12;
  const friction = route.friction + recent + momentumRisk + missing;
  const score = Math.max(0, 95 - friction);
  return {
    score, route: route.title, friction, budget: route.budget, time: route.time,
    steps: [
      'Verify ' + p.name + ' through official documentation and cross-check the app and contracts. Snapshot networks: ' + networks + '. Confirm current support and eligibility.',
      route.action,
      'Budget assumption: ' + route.budget + ' and ' + route.time + '. Quote first and skip if test costs or minimum size exceed your limit. No incentives are verified by the snapshot.',
      route.exit,
      'Record the date, network, action and any official eligibility criteria. Review weekly or on a security or liquidity change. Skip repeat activity without a documented reason.',
    ],
  };
}
