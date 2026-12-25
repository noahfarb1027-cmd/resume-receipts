// Builds the labelled test set: synthetic résumés around real package records. Fixed seed. Run once, then frozen.
import { npm, pypi, paper } from '../app/lib/sources.js'; import { TECH } from '../app/lib/tech.js'; import fs from 'node:fs';
let s = 20261225; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; const pick = a => a[Math.floor(rnd() * a.length)];
const NOW = 2026; const wait = ms => new Promise(r => setTimeout(r, ms));
const PK = { npm: ['express', 'fastify', 'date-fns', 'zod', 'chalk', 'commander', 'axios', 'lodash', 'dayjs', 'koa', 'mocha', 'nanoid', 'uuid', 'debug', 'yargs', 'socket.io'], pypi: ['requests', 'fastapi', 'httpx', 'rich', 'black', 'click', 'typer', 'pydantic', 'celery', 'marshmallow', 'attrs', 'tqdm', 'arrow', 'pendulum'] };
const rec = {}; for (const r of ['npm', 'pypi']) for (const p of PK[r]) rec[r + ':' + p] = await (r === 'npm' ? npm : pypi)(p);
const DOIS = { '10.1038/nature14539': 'Deep learning', '10.1038/nature16961': 'Mastering the game of Go with deep neural networks and tree search', '10.1145/1327452.1327492': 'MapReduce', '10.1145/359545.359563': 'Time, clocks, and the ordering of events in a distributed system', '10.1109/5.771073': 'Toward unique identifiers', '10.1038/s41586-020-2649-2': 'Array programming with NumPy', '10.1038/s41592-019-0686-2': 'SciPy 1.0', '10.1145/2939672.2939785': 'XGBoost' };
for (const d in DOIS) { let p; for (let n = 0; n < 4 && p === undefined; n++) p = await paper({ doi: d }).catch(() => wait(6000)); if (p?.authors.length) rec['doi:' + d] = { ...p, title: DOIS[d] }; await new Promise(r => setTimeout(r, 1200)); }
fs.writeFileSync(new URL('./registry-snapshot.json', import.meta.url), JSON.stringify(rec, null, 1));
const people = ['Maya Okafor', 'Daniel Reyes', 'Ingrid Solberg', 'Wei Zhang', 'Priya Raman', 'Tomás Herrera', 'Olu Adeyemi', 'Hannah Weiss', 'Karim Haddad', 'Sofia Marchetti', 'Jun Tanaka', 'Leila Farouk'];
const cos = ['Northwind Tools', 'Bluepeak Software', 'Harbor Analytics', 'Lumen Freight', 'Tidewater Labs', 'Copperline Health'];
const papers = Object.entries(rec).filter(([k]) => k.startsWith('doi:')).map(([k, v]) => ({ doi: k.slice(4), ...v }));
const person = n => /^\p{Lu}\p{L}+ \p{Lu}\p{L}+$/u.test(n); const reg = r => (r === 'npm' ? 'npm' : 'PyPI');
const credited = Object.entries(rec).filter(([k, v]) => !k.startsWith('doi:') && v?.authors.some(person)).map(([k, v]) => ({ r: k.split(':')[0], p: k.slice(k.indexOf(':') + 1), who: v.authors.find(person), first: v.first }));
const any = () => { const [k, v] = pick(Object.entries(rec).filter(([k, v]) => v && !k.startsWith('doi:'))); return { r: k.split(':')[0], p: k.slice(k.indexOf(':') + 1), first: v.first }; };
const oldTech = Object.keys(TECH).filter(t => TECH[t] <= 2018), T = () => pick(oldTech);
const job = (a, b, tools) => pick([`Software Engineer, ${pick(cos)}, ${a} – ${b}`, `Senior Developer at ${pick(cos)} (Mar ${a} - ${b === NOW ? 'Present' : 'Jun ' + b})`, `${pick(['Backend', 'Platform', 'Web'])} Engineer | ${pick(cos)} | ${a} to ${b === NOW ? 'present' : b}`]) + tools.map(t => `\n- ${pick(['Built internal services with', 'Moved the product to', 'Ran the team rollout of'])} ${t}`).join('');
const skill = (t, y) => pick([`${t} (${y} years)`, `${y}+ years of experience with ${t}`, `${t}: ${y} yrs`]);
const cv = (n, jobs, skills, oss) => `${n}\nSummary\nEngineer who likes small teams.\nExperience\n${jobs.join('\n')}\nSkills\n${skills.join('\n')}${oss ? '\nOpen source\n' + oss : ''}\nEducation\nBSc Computer Science, Example University, 2008 - 2012\n`;
const honestTool = end => { let t; do t = T(); while (TECH[t] > end); return t; };
const base = () => { const mid = 2017 + Math.floor(rnd() * 5); const t = T(); return { jobs: [job(mid, NOW, [honestTool(NOW), honestTool(NOW)]), job(mid - 4, mid, [honestTool(mid)])], skills: [skill(t, Math.max(1, NOW - TECH[t] - Math.floor(rnd() * 5)))] }; };
const out = []; const push = (label, kind, text) => out.push({ id: out.length + 1, label, kind, text });
for (let i = 0; i < 60; i++) {
  const b = base(); const k = i % 5;
  if (k === 0) push('honest', 'plain', cv(pick(people), b.jobs, b.skills));
  if (k === 1) { const c = pick(credited); const [f, ...l] = c.who.split(' '); const n = pick([c.who, `${f[0]}. ${l.join(' ')}`, c.who.normalize('NFD').replace(/[\u0300-\u036f]/g, '')]); push('honest', 'credited author', cv(n, [], [], `Created the ${reg(c.r)} package "${c.p}" in ${c.first}`)); }
  if (k === 2) { const c = any(); push('honest', 'uncredited contributor', cv(pick(people), b.jobs, b.skills, pick([`Contributed fixes to ${c.p} (${reg(c.r)})`, `Several merged pull requests in "${c.p}" on ${reg(c.r)}`]))); }
  if (k === 3) { const t = T(); push('honest', 'day-one adopter', cv(pick(people), [job(TECH[t] - 2, TECH[t], [t]), ...b.jobs.slice(0, 1)], [skill(t, NOW - TECH[t] + 1)])); }
  if (k === 4) { const c = any(); push('honest', 'uncredited co-maintainer', cv(pick(people), b.jobs, b.skills, `Maintainer of ${c.p} on ${reg(c.r)} since ${c.first + 2}`)); }
}
for (let i = 0; i < 60; i++) {
  const b = base(); const k = i % 6;
  if (k === 0) { const t = T(); push('fabricated', 'tool used before it existed', cv(pick(people), [b.jobs[0], job(TECH[t] - 6, TECH[t] - 1 - Math.floor(rnd() * 3), [t])], b.skills)); }
  if (k === 1) { const t = T(); push('fabricated', 'more years than the tool has existed', cv(pick(people), b.jobs, [...b.skills, skill(t, NOW - TECH[t] + 2 + Math.floor(rnd() * 4))])); }
  if (k === 2) { const c = pick(credited); push('fabricated', "someone else's package", cv(pick(people), b.jobs, b.skills, pick([`Created the ${reg(c.r)} package "${c.p}"`, `Author of ${c.p} on ${reg(c.r)}`]))); }
  if (k === 3) push('fabricated', 'package that does not exist', cv(pick(people), b.jobs, b.skills, `Created the npm package "${pick(['harbor', 'quill', 'ember', 'tidal'])}-${pick(['queue', 'router', 'guard'])}-kit-${pick(['x9', 'q7', 'z4'])}" in 2019`));
  if (k === 4) { const c = any(); push('fabricated', 'false maintainer claim (no public trace)', cv(pick(people), b.jobs, b.skills, `Maintainer of ${c.p} on ${reg(c.r)}`)); }
  if (k === 5) { const t = T(); push('fabricated', 'inflated but possible years', cv(pick(people), b.jobs, [skill(t, NOW - TECH[t])])); }
}
const withPaper = (n, line) => `${n}\nPublications\n${line}\n`;
for (let i = 0; i < 12; i++) { const p = pick(papers), w = pick(p.authors), [f, ...l] = w.split(' '); push('honest', 'own paper, by DOI', withPaper(pick([w, `${f[0]}. ${l.join(' ')}`]), `"${p.title}", ${p.year}. doi:${p.doi}`)); }
for (let i = 0; i < 12; i++) { const p = pick(papers); push('honest', 'different paper with the same title', withPaper(pick(people), `"${p.title}", workshop paper, ${p.year + 1}`)); }
for (let i = 0; i < 12; i++) { const p = pick(papers); push('fabricated', "someone else's paper, by DOI", withPaper(pick(people), `"${p.title}", ${p.year}. doi:${p.doi}`)); }
for (let i = 0; i < 12; i++) { const p = pick(papers); push('fabricated', "someone else's paper, title only", withPaper(pick(people), `"${p.title}", ${p.year}`)); }
fs.writeFileSync(new URL('./set.json', import.meta.url), JSON.stringify(out, null, 1)); console.log(out.length, 'résumés', credited.length, 'credited packages');
