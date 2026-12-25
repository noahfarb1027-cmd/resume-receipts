import fs from 'node:fs'; import { extract } from '../app/lib/extract.js'; import { check } from '../app/lib/check.js';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))); const set = read('./set.json'), reg = read('./registry-snapshot.json');
const src = { npm: async n => reg['npm:' + n] ?? null, pypi: async n => reg['pypi:' + n] ?? null, paper: async c => c.doi ? reg['doi:' + c.doi] ?? null : (h => h.length ? { byTitle: h } : null)(Object.entries(reg).filter(([k, v]) => k.startsWith('doi:') && v.title.toLowerCase() === c.title.toLowerCase()).map(([, v]) => v)) };
const by = {}; const wrong = []; const c = { honest: 0, fabricated: 0, hf: 0, ff: 0 };
for (const r of set) { const { name, claims } = extract(r.text, 2026); const v = []; for (const x of claims) v.push({ x, ...(await check(x, name, src, 2026)) });
  const flag = v.some(a => a.verdict === 'ask'); c[r.label]++; if (flag) c[r.label === 'honest' ? 'hf' : 'ff']++;
  const k = by[r.label + ' | ' + r.kind] ??= { n: 0, flagged: 0, backed: 0 }; k.n++; k.flagged += flag; k.backed += v.some(a => a.verdict === 'backed');
  if (flag !== (r.label === 'fabricated')) wrong.push([r.id, r.label, r.kind, v.filter(a => a.verdict === 'ask').map(a => a.says).join(' / ')]); }
console.table(by); console.log(`Honest résumés wrongly questioned: ${c.hf} of ${c.honest}. Fabricated résumés questioned: ${c.ff} of ${c.fabricated}.`);
if (process.argv.includes('-v')) for (const w of wrong) console.log(w.join(' | '));
