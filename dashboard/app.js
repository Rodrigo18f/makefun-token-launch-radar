'use strict';
const data = window.radar;
const byId = id => document.getElementById(id);
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
const dollars = value => compact.format(value);
const pageSize = 6;
const query = new URLSearchParams(location.search);
const modal = byId('modal');
const search = byId('search');
const category = byId('category');
const scope = byId('scope');
let sort = query.get('sort') === 'farm' ? 'farm' : 'value';
let page = 0;

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function show(label, ...content) {
  byId('modal-label').textContent = label;
  byId('detail').replaceChildren(...content);
  if (!modal.open) modal.showModal();
}

function openProtocol(row) {
  const grid = node('div', undefined, 'detail-grid');
  const valuation = node('section');
  valuation.append(node('h3', 'Conditional launch value'), node('strong', dollars(row.implied_value_usd), 'value'),
    node('p', 'Peer scenario ' + dollars(row.low) + ' – ' + dollars(row.high)),
    node('p', dollars(row.tvl) + ' TVL × ' + row.multiple + ' peer multiple × ' + row.trend + ' trend × ' + row.maturity + ' maturity'),
    node('small', row.peers + ' category peers · ' + data.marketPeers + ' pooled peers'));
  const farm = node('section');
  farm.append(node('h3', 'Farm readiness'), node('strong', row.farm_score + ' / 100', 'farm'),
    node('p', row.farm_route + ' · ' + row.farm_time), node('p', row.farm_budget),
    node('small', 'Score: 95 less ' + row.farm_friction + ' friction points'));
  grid.append(valuation, farm);
  const plan = node('ol');
  row.farm_steps.forEach(step => plan.append(node('li', step)));
  const scopeText = row.watch ? 'Official watchlist' : 'Expanded screen';
  const listing = row.age === null ? 'Listing age unreported' : row.age + ' days tracked';
  show('VALUE RANK #' + row.rank + ' · ' + scopeText.toUpperCase(), node('h2', row.name),
    node('p', [row.category || 'Uncategorized', row.chains.join(', ') || 'Networks unreported', listing].join(' · '), 'dialog-summary'),
    grid, node('h3', 'Farm plan'), plan,
    node('p', row.flags.concat('Token status and incentives may change after the snapshot.').join(' · '), 'flags'));
}

function render() {
  const term = search.value.trim().toLowerCase();
  const filtered = data.rows.filter(row =>
    (!term || [row.name, row.slug, ...row.chains].some(value => value.toLowerCase().includes(term))) &&
    (!category.value || (row.category || 'Uncategorized') === category.value) &&
    (!scope.value || row.watch === (scope.value === 'watch')));
  if (sort === 'farm') filtered.sort((a, b) => b.farm_score - a.farm_score || a.rank - b.rank);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, pages - 1);
  const rows = filtered.slice(page * pageSize, (page + 1) * pageSize).map(row => {
    const tr = node('tr');
    const label = node('td');
    const open = node('button', row.name, 'open');
    open.type = 'button';
    open.addEventListener('click', () => openProtocol(row));
    const meta = (row.category || 'Uncategorized') + ' · ' + (row.watch ? 'Watchlist' : 'Expanded');
    label.append(open, node('span', meta, 'protocol-meta'));
    const trend = row.change === null ? '—' : (row.change > 0 ? '+' : '') + row.change.toFixed(1) + '%';
    tr.append(node('td', '#' + row.rank), label, node('td', dollars(row.tvl)),
      node('td', trend, row.change > 0 ? 'positive' : row.change < 0 ? 'negative' : ''),
      node('td', dollars(row.implied_value_usd), 'value'), node('td', String(row.farm_score), 'farm'));
    return tr;
  });
  if (!rows.length) {
    const cell = node('td', 'No protocols match these filters.');
    cell.colSpan = 6;
    const tr = node('tr');
    tr.append(cell);
    rows.push(tr);
  }
  byId('rows').replaceChildren(...rows);
  byId('count').textContent = filtered.length + ' of ' + data.rows.length + ' candidates · ' +
    (sort === 'value' ? 'sorted by modeled launch value' : 'sorted by estimated farm readiness');
  byId('page').textContent = 'Page ' + (page + 1) + ' of ' + pages;
  byId('prev').disabled = page === 0;
  byId('next').disabled = page + 1 === pages;
  document.querySelectorAll('[data-sort]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sort === sort)));
}

if (!data) {
  byId('count').textContent = 'Snapshot data missing. Generate the dashboard with main.ts.';
} else {
  byId('date').textContent = data.as_of;
  byId('candidates').textContent = data.rows.length;
  byId('universe').textContent = 'From ' + data.universe + ' snapshot protocols';
  byId('coverage').textContent = data.rows.filter(row => row.watch).length + ' / ' + data.watchlist;
  byId('peers').textContent = data.marketPeers;
  byId('excluded').textContent = data.tokenRecords + ' token records set aside';
  for (const item of [...new Set(data.rows.map(row => row.category || 'Uncategorized'))].sort()) {
    category.add(new Option(item, item));
  }
  category.value = query.get('category') || '';
  scope.value = query.get('scope') || '';
  search.value = query.get('q') || '';
  const refresh = () => { page = 0; render(); };
  search.addEventListener('input', refresh);
  category.addEventListener('change', refresh);
  scope.addEventListener('change', refresh);
  byId('reset').addEventListener('click', () => { search.value = ''; category.value = ''; scope.value = ''; refresh(); });
  byId('prev').addEventListener('click', () => { page--; render(); });
  byId('next').addEventListener('click', () => { page++; render(); });
  document.querySelectorAll('[data-sort]').forEach(button => button.addEventListener('click', () => { sort = button.dataset.sort; refresh(); }));
  byId('close').addEventListener('click', () => modal.close());
  byId('method').addEventListener('click', () => show('MODEL NOTES', node('h2', 'How to read the radar'),
    node('h3', 'Coverage'), node('p', 'Includes the entire official watchlist and screens additional records for token identifiers, market cap, and likely derivative or exchange products. The snapshot does not expose parent links; expanded candidates need independent verification.'),
    node('h3', 'Launch value'), node('p', 'TVL multiplied by the median circulating market-cap / TVL peer ratio in log space, with category weight n/(n+8). Ratios are capped at 0.03–12× before estimating. The 25th and 75th peer percentiles form scenarios, widened for missing inputs. This is a conditional circulating-value proxy. Supply, dilution and launch odds are unobserved.'),
    node('h3', 'Trend and maturity'), node('p', '7-day TVL change is capped at ±30% and applied at 0.65 sensitivity. Listing age raises the maturity factor from 0.80 to 1.15 over 730 days. Missing values use 1.0. Listing age measures DefiLlama tracking history.'),
    node('h3', 'Farm readiness'), node('p', '95 less the category route friction and penalties for short tracking history, steep TVL drawdown or missing evidence. Budgets and timings are planning assumptions. Any actual incentive, fee, access or security claim requires verification.')));
  render();
  const selected = data.rows.find(row => row.slug === query.get('detail'));
  if (selected) openProtocol(selected);
}
