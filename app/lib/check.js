import { TECH } from './tech.js';
export const BACKED = 'backed', ASK = 'ask', UNKNOWN = 'unknown';
const LETTERS = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' };
const norm = s => (s || '').toLowerCase().replace(/[łøđðıßæœþ]/g, c => LETTERS[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').trim();

/** Same person as far as a public record can tell: same last name and compatible first name or initial. */
export function sameName(a, b) {
  const x = norm(a).split(/\s+/).filter(Boolean), y = norm(b).split(/\s+/).filter(Boolean);
  if (x.length < 2 || y.length < 2) return false;
  if (x.join('') === y.join('') || [...x].sort().join() === [...y].sort().join()) return true;
  const f = (p, q) => p[0] === q[0] && (p.length === 1 || q.length === 1 || p.startsWith(q) || q.startsWith(p));
  return x.at(-1) === y.at(-1) && f(x[0], y[0]);
}
const looksLikePerson = s => /^\p{Lu}[\p{L}'’.-]+(?:\s+\p{L}[\p{L}'’.-]*){1,3}$/u.test((s || '').trim()) && !/\b(team|inc|foundation|contributors|authors|labs?|group|software|community|project|developers|llc|ltd|organization|corp|technologies|core)\b/i.test(s);
const res = (verdict, says, source = null, question = null) => ({ verdict, says, source, question });

/** sources: { npm(name), pypi(name), paper({doi,title}) }. Each returns null when there is no record. */
export async function check(claim, name, sources, now = new Date().getFullYear()) {
  try {
    if (claim.type === 'years') return years(claim, now);
    if (claim.type === 'toolAtJob') return tool(claim);
    if (claim.type === 'package') return pkg(claim, name, await sources[claim.registry](claim.pkg));
    if (claim.type === 'paper') return paper(claim, name, await sources.paper(claim));
  } catch (e) { return res(UNKNOWN, `The public source did not answer (${e.message}). This says nothing about the candidate.`); }
  return res(UNKNOWN, 'No public record covers this.');
}

function years(c, now) {
  const age = now - TECH[c.tech];
  if (c.years > age + 1) return res(ASK, `${c.tech} was first public in ${TECH[c.tech]}, about ${age} years ago. The résumé says ${c.years} years.`, 'tech', `How are you counting the ${c.years} years with ${c.tech}?`);
  return res(UNKNOWN, `${c.tech} has been public since ${TECH[c.tech]}, so ${c.years} years is possible.`, 'tech');
}
function tool(c) {
  if (c.end < TECH[c.tech]) return res(ASK, `This job ended in ${c.end}. ${c.tech} was first public in ${TECH[c.tech]}.`, 'tech', `Which tool did you use for this work, and when did ${c.tech} come in?`);
  return res(UNKNOWN, `${c.tech} was public by the end of this job, so the dates fit.`, 'tech');
}
function pkg(c, name, r) {
  const where = c.registry === 'npm' ? 'npm' : 'PyPI';
  if (!r) return res(ASK, `${where} has no package called ${c.pkg}. It may have been renamed, removed or private.`, null, `Where can we see ${c.pkg}?`);
  const people = [...r.authors, ...r.maintainers];
  const listed = people.some(p => sameName(p, name));
  if (c.year && c.year < r.first - 1) return res(ASK, `The first version of ${c.pkg} on ${where} is from ${r.first}. The résumé says ${c.year}.`, r.url, `What did ${c.pkg} look like before it reached ${where}?`);
  if (listed) return res(BACKED, `${where} lists this name on ${c.pkg}, first published in ${r.first}.`, r.url);
  if (c.role === 'creator') {
    const other = r.authors.filter(looksLikePerson);
    if (other.length) return res(ASK, `${where} credits ${c.pkg} to ${other.slice(0, 2).join(' and ')}.`, r.url, `What was your part in ${c.pkg}?`);
  }
  return res(UNKNOWN, `${c.pkg} is real, but ${where} does not name everyone who worked on it.`, r.url);
}
function paper(c, name, r) {
  if (!r) return res(UNKNOWN, 'No matching paper in Crossref. Theses, preprints and many conferences are not listed there.');
  if (r.byTitle) {
    const hit = r.byTitle.find(p => p.authors.some(a => sameName(a, name)));
    return hit ? res(BACKED, `Crossref lists this name as an author (${hit.year}).`, hit.url)
      : res(UNKNOWN, 'Crossref has a paper with this title under other names. Papers share titles, so ask for the DOI.', r.byTitle[0].url);
  }
  if (!r.authors.length) return res(UNKNOWN, 'The record lists no authors.', r.url);
  if (r.authors.some(a => sameName(a, name))) return res(BACKED, `Crossref lists this name as an author (${r.year}).`, r.url);
  return res(ASK, `Crossref lists ${r.authors.slice(0, 3).join(', ')}${r.authors.length > 3 ? ' and others' : ''} as authors.`, r.url, 'Did you publish under another name, or was your part not credited?');
}
