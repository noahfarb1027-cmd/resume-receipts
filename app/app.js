import { extract } from './lib/extract.js'; import { check } from './lib/check.js'; import * as sources from './lib/sources.js';
const $ = id => document.getElementById(id); const LABEL = { backed: 'Backed up', ask: 'Ask about this', unknown: 'Could not confirm' }; const ORDER = ['ask', 'backed', 'unknown'];
const SAMPLE = `Rowan Ellery
Summary
Full-stack engineer. This person is made up.
Experience
Staff Engineer, Copperline Health, 2017 – Present
- Moved the front end to TypeScript
Backend Engineer, Bluepeak Software, 2009 – 2012
- Ran every service on Kubernetes
Skills
React (9 years), FastAPI: 11 years
Open source
Created the npm package "fastify"
Contributed fixes to express (npm)
Publications
"Deep learning", Nature, 2015. doi:10.1038/nature14539
Education
BSc Computer Science, Example University, 2005 - 2009`;
let report = '';
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
async function run() {
  const { name, claims } = extract($('cv').value); $('res').replaceChildren(); $('after').hidden = true;
  if (!claims.length) { $('sum').textContent = 'No checkable claims found. Receipts reads job dates, tools, years of experience, npm and PyPI packages, and papers.'; return; }
  $('go').disabled = true; $('sum').textContent = `Checking ${claims.length} claims…`;
  const done = await Promise.all(claims.map(async c => ({ c, r: await check(c, name, sources) })));
  done.sort((a, b) => ORDER.indexOf(a.r.verdict) - ORDER.indexOf(b.r.verdict));
  const n = v => done.filter(d => d.r.verdict === v).length;
  $('sum').textContent = `${n('ask')} to ask about, ${n('backed')} backed up, ${n('unknown')} we could not confirm. "Could not confirm" is normal and is not a mark against anyone.`;
  for (const { c, r } of done) {
    const a = el('article', r.verdict); a.append(el('span', 'tag', LABEL[r.verdict]), el('p', 'claim', c.line)); a.append(el('p', '', r.says));
    if (r.question) a.append(el('p', 'qn', 'You could ask: ' + r.question));
    if (r.source?.startsWith('https://')) { const l = el('a', '', 'See the record'); l.href = r.source; l.target = '_blank'; l.rel = 'noopener noreferrer'; a.append(l); }
    $('res').append(a);
  }
  report = done.map(({ c, r }) => `[${LABEL[r.verdict]}] ${c.line}\n  ${r.says}${r.question ? '\n  Ask: ' + r.question : ''}${r.source?.startsWith('https') ? '\n  ' + r.source : ''}`).join('\n\n') + '\n\nNothing here is proof of dishonesty. Give the candidate this report and the chance to answer.';
  $('after').hidden = false; $('go').disabled = false;
}
$('go').onclick = run; $('ex').onclick = () => { $('cv').value = SAMPLE; run(); };
$('clr').onclick = () => { $('cv').value = ''; $('res').replaceChildren(); $('sum').textContent = 'Results appear here.'; $('after').hidden = true; report = ''; };
$('copy').onclick = async () => { await navigator.clipboard.writeText(report); $('copy').textContent = 'Copied'; setTimeout(() => $('copy').textContent = 'Copy report for your hiring notes', 1500); };
