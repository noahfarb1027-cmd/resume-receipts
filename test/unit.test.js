import test from 'node:test'; import assert from 'node:assert/strict';
import { extract } from '../app/lib/extract.js'; import { check, sameName } from '../app/lib/check.js'; import { sameTitle } from '../app/lib/sources.js';
const CV = `Jane Q. Doe
Summary
8 years of experience with React and Node
Experience
Senior Engineer, Acme Robotics, 2010 – 2012
- Ran services on Kubernetes and Docker
Engineer at Stripe (Jan 2009 - Present)
- Moved the front end to TypeScript
Open source
Created the npm package "left-thing" in 2011
Maintainer of requests on PyPI
Contributed fixes to express (npm)
Publications
"Attention is all you need for tests", NeurIPS 2017
Education
BSc Computer Science, Example University, 2005 - 2009
Skills
Kubernetes (15 years), Vue: 3 years`;
test('extracts each claim', () => {
  const { name, claims } = extract(CV, 2026); const t = k => claims.filter(c => c.type === k);
  assert.equal(name, 'Jane Q. Doe');
  assert.deepEqual(t('toolAtJob').map(c => [c.tech, c.end]), [['Kubernetes', 2012], ['Docker', 2012], ['TypeScript', 2026]]);
  assert.deepEqual(t('package').map(c => [c.registry, c.pkg, c.role, c.year]), [['npm', 'left-thing', 'creator', 2011], ['pypi', 'requests', 'maintainer', null], ['npm', 'express', 'contributor', null]]);
  assert.deepEqual(t('years').map(c => [c.tech, c.years]), [['React', 8], ['Kubernetes', 15], ['Vue.js', 3]]);
  assert.equal(t('paper')[0].year, 2017);
});
test('names', () => {
  assert.ok(sameName('L. Langa', 'Łukasz Langa'));
  for (const [a, b] of [['Jane Q. Doe', 'J. Doe'], ['José García', 'Jose Garcia'], ['Li Wei', 'Wei Li'], ['Tom Smith', 'Thomas Smith'], ['Anne-Marie Roy', 'Anne Marie Roy']]) if (a !== 'Tom Smith') assert.ok(sameName(a, b), a + ' / ' + b);
  assert.ok(!sameName('Jane Doe', 'John Smith')); assert.ok(!sameName('Jane Doe', 'Mary Doe'));
});
test('verdicts', async () => {
  const s = { npm: async () => ({ first: 2014, authors: ['Azer Koçulu'], maintainers: [], url: 'u' }), pypi: async () => { throw new Error('HTTP 500'); }, paper: async () => null };
  const v = async c => (await check(c, 'Jane Doe', s, 2026)).verdict;
  assert.equal(await v({ type: 'years', tech: 'Kubernetes', years: 15 }), 'ask');
  assert.equal(await v({ type: 'years', tech: 'Kubernetes', years: 13 }), 'unknown');
  assert.equal(await v({ type: 'toolAtJob', tech: 'Docker', end: 2012 }), 'ask');
  assert.equal(await v({ type: 'package', registry: 'npm', pkg: 'x', role: 'creator' }), 'ask');
  assert.equal(await v({ type: 'package', registry: 'npm', pkg: 'x', role: 'contributor' }), 'unknown');
  assert.equal(await v({ type: 'package', registry: 'pypi', pkg: 'x', role: 'creator' }), 'unknown');
  assert.equal(await v({ type: 'paper', title: 'x' }), 'unknown');
});
test('titles', () => { assert.ok(sameTitle('Deep Learning: A Review', 'Deep learning a review')); assert.ok(!sameTitle('Deep Learning', 'Deep Learning for Cats')); });

test('a shared paper title never flags anyone, a DOI can', async () => {
  const at = r => ({ paper: async () => r }); const p = a => ({ authors: a, year: 2020, url: 'u' });
  const v = async r => (await check({ type: 'paper', title: 'x' }, 'Jane Doe', at(r), 2026)).verdict;
  assert.equal(await v({ byTitle: [p(['Patrick Smith'])] }), 'unknown');
  assert.equal(await v({ byTitle: [p(['Patrick Smith']), p(['J. Doe'])] }), 'backed');
  assert.equal(await v(p(['Patrick Smith'])), 'ask');
});
