// Each lookup sends one public name (a package, paper or company). The résumé and the candidate's name are never sent.
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, again = true) => { const r = await fetch(url); if (r.status === 429 && again) { await wait(2500); return get(url, false); } if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const list = s => (s || '').split(/,| and /).map(x => x.replace(/<.*?>/g, '').trim()).filter(Boolean);
const year = s => +String(s).slice(0, 4);
export async function npm(name) {
  const d = await get('https://registry.npmjs.org/' + name.replace('/', '%2F')); if (!d?.time) return null;
  const dates = Object.entries(d.time).filter(([k]) => k !== 'created' && k !== 'modified').map(([, v]) => v).sort();
  if (!dates.length) return null;
  const person = p => typeof p === 'string' ? p.replace(/[<(].*/, '').trim() : p?.name;
  const vs = Object.values(d.versions || {}); const ends = [d, vs[0], vs.at(-1)].filter(Boolean);
  return { first: year(dates[0]), authors: [...new Set(ends.map(v => person(v.author)).filter(Boolean))],
    maintainers: [...new Set(ends.flatMap(v => [...(v.contributors || []), ...(v.maintainers || [])].map(person)).filter(Boolean))], url: 'https://www.npmjs.com/package/' + name };
}
export async function pypi(name) {
  const d = await get(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`); if (!d) return null;
  const dates = Object.values(d.releases || {}).flat().map(f => f.upload_time).sort(); if (!dates.length) return null;
  const fromMail = s => list(s).map(x => x.replace(/^"|"$/g, '')).filter(x => !x.includes('@'));
  return { first: year(dates[0]), authors: [...new Set([...list(d.info.author), ...fromMail(d.info.author_email)])],
    maintainers: [...new Set([...list(d.info.maintainer), ...fromMail(d.info.maintainer_email)])], url: 'https://pypi.org/project/' + name + '/' };
}
const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean));
export function sameTitle(a, b) { const x = words(a), y = words(b); const n = [...x].filter(w => y.has(w)).length; return n / Math.max(x.size, y.size) >= 0.9; }
export async function paper({ doi, title }) {
  let w;
  if (doi) w = (await get('https://api.crossref.org/works/' + encodeURIComponent(doi)))?.message;
  else { const d = await get('https://api.crossref.org/works?rows=5&query.bibliographic=' + encodeURIComponent(title)); 
    // Different papers share titles, so collect every match and let the check treat it as weak evidence.
    const same = (d?.message.items || []).filter(i => i.title?.[0] && i.author?.length && sameTitle(i.title[0], title));
    return same.length ? { byTitle: same.map(record) } : null; }
  return w ? record(w) : null;
}
function record(w) {
  return { authors: (w.author || []).map(a => [a.given, a.family].filter(Boolean).join(' ')).filter(Boolean), year: w.issued?.['date-parts']?.[0]?.[0], url: 'https://doi.org/' + w.DOI };
}
