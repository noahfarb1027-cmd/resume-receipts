import { findTech } from './tech.js';
const Y = '((?:19|20)\\d{2})';
const RANGE = new RegExp(`(?:[A-Za-z]{3,9}\\.?\\s+)?${Y}\\s*(?:-|–|—|to)\\s*(?:(?:[A-Za-z]{3,9}\\.?\\s+)?${Y}|(present|now|current))`, 'i');
const clean = s => s.replace(/^[\s•*\-–—|,:]+|[\s•*\-–—|,:(]+$/g, '').trim();

/** Reads a résumé as plain text and returns the claims a public record could speak to. */
export function extract(text, now = new Date().getFullYear()) {
  const lines = text.split(/\r?\n/).map(l => l.trim());
  const name = clean(lines.find(Boolean) || '');
  const claims = []; let job = null; let section = '';
  const add = c => { if (!claims.some(d => d.type === c.type && d.key === c.key)) claims.push(c); };
  for (const line of lines) {
    if (!line) continue;
    const head = line.replace(/[:\s]+$/, '');
    if (/^(education|skills|projects|open source|publications|papers|experience|work experience|employment|summary|certifications|volunteering)$/i.test(head)) { section = head.toLowerCase(); job = null; continue; }
    const pkg = readPackage(line);
    if (pkg) { add({ type: 'package', key: `${pkg.registry}:${pkg.pkg}`, line, ...pkg }); continue; }
    const doi = line.match(/\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)]/);
    const title = line.match(/["“]([^"”]{12,})["”]/);
    if (doi || (title && /publication|paper/.test(section))) {
      const y = line.replace(doi?.[0] || '', '').match(new RegExp(`\\b${Y}\\b`));
      add({ type: 'paper', key: (doi?.[0] || title[1]).toLowerCase(), line, doi: doi?.[0], title: title?.[1].replace(/[.,]$/, ''), year: y ? +y[1] : null }); continue;
    }
    const r = line.match(RANGE);
    const bullet = /^[•*\-–]/.test(line);
    if (r && !bullet && !/education|certif/.test(section) && !/universit|college|b\.?sc|m\.?sc|bachelor|master of|ph\.?d/i.test(line)) {
      const start = +r[1], end = r[2] ? +r[2] : now;
      const company = readCompany(clean(line.replace(r[0], '').replace(/[()]/g, ' ')));
      job = { start, end, company };
      continue;
    }
    for (const e of readYears(line)) add({ type: 'years', key: e.tech, line, ...e });
    if (job && bullet) for (const tech of findTech(line)) add({ type: 'toolAtJob', key: `${tech}:${job.end}`, line, tech, start: job.start, end: job.end, company: job.company });
  }
  return { name, claims };
}

function readCompany(s) {
  const at = s.match(/\s(?:at|@)\s+(.+)$/);
  const part = at ? at[1] : s.split(/\s*[,|–—]\s*|\s+-\s+/).filter(Boolean)[1];
  return part ? clean(part.split(/\s*[,|]\s*/)[0]) : null;
}

function readPackage(line) {
  const url = line.match(/npmjs\.com\/package\/((?:@[\w.-]+\/)?[\w.-]+)|pypi\.org\/project\/([\w.-]+)/i);
  let registry, pkg;
  if (url) { registry = url[1] ? 'npm' : 'pypi'; pkg = url[1] || url[2]; }
  else {
    const reg = line.match(/\b(npm|PyPI)\b/i); if (!reg) return null;
    const id = '((?:@[\\w.-]+\\/)?[A-Za-z0-9][\\w.-]*[A-Za-z0-9])';
    const m = line.match(new RegExp('[`"“]' + id + '[`"”]')) || line.match(new RegExp(`${id}\\s*(?:\\((?:npm|PyPI)|on (?:npm|PyPI))`, 'i'))
      || line.match(new RegExp(`(?:npm|PyPI) (?:package|library|module)\\s+${id}`, 'i'));
    if (!m) return null;
    registry = reg[1].toLowerCase(); pkg = m[1];
  }
  const role = /\b(contribut|patch|fixed|pull request)/i.test(line) ? 'contributor' : /\bmaintain/i.test(line) && !/\b(creat|author|wrote|built)/i.test(line) ? 'maintainer' : 'creator';
  const y = line.match(new RegExp(`(?:in|since|from|\\()\\s*(?:[A-Za-z]{3,9}\\s+)?${Y}\\b`, 'i'));
  return { registry, pkg: registry === 'pypi' ? pkg.toLowerCase() : pkg, role, year: y ? +y[1] : null };
}

function readYears(line) {
  const out = [];
  for (const m of line.matchAll(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b(?:['’]? (?:of )?(?:professional |production |hands-on )?(?:experience )?)?\s*(?:with|in|of|using|building with|writing)?\s*([^.;()\d]{2,80})/gi))
    { const t = findTech(m[2])[0]; if (t && m[2].trimStart().search(/\S/) === 0) out.push({ tech: t, years: +m[1] }); }
  for (const part of line.split(/[;,|•]/)) {
    const m = part.match(/^(.{2,30}?)\s*(?:\(|:|-|–)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)/i);
    if (m) { const t = findTech(m[1])[0]; if (t) out.push({ tech: t, years: +m[2] }); }
  }
  return out;
}
