import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';
import { buildRadar } from './radar.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

function option(name: string, fallback: string) {
  const flag = process.argv.indexOf(name);
  if (flag === -1) return fallback;
  const value = process.argv[flag + 1];
  if (!value || value.startsWith('--')) throw new Error('Missing value for ' + name);
  return value;
}

const input = option('--input', '/input/snapshot.json');
const out = option('--output', process.env.MAKEFUN_OUTPUT_DIR || '/output');
const snapshot = JSON.parse(readFileSync(input, 'utf8'));
const radar = buildRadar(snapshot);
const uniqueSlugs = new Set(radar.rows.map(row => row.slug));
const boardValid = uniqueSlugs.size === radar.rows.length && radar.rows.every(row =>
  Number.isSafeInteger(row.implied_value_usd) && row.implied_value_usd > 0 &&
  row.low <= row.implied_value_usd && row.high >= row.implied_value_usd &&
  row.farm_steps.length >= 3 && row.farm_steps.length <= 12 &&
  row.farm_steps.every(step => step.trim().length >= 20 && step.trim().length <= 600));
if (!boardValid) throw new Error('Invalid valuation range, duplicate candidate, or malformed farm plan');

mkdirSync(out, { recursive: true });
cpSync(join(root, 'dashboard'), join(out, 'dashboard'), { recursive: true });
writeFileSync(join(out, 'board.json'), JSON.stringify(radar) + '\n');
writeFileSync(join(out, 'data.js'), 'window.radar = ' + JSON.stringify(radar) + ';\n');

if (!process.argv.includes('--preview')) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, { text_max_bytes: 65_536 }));
}
console.log(radar.rows.length + ' ranked candidates | ' + radar.watchlist + ' watchlist entries | ' + radar.tokenRecords + ' token records set aside');
