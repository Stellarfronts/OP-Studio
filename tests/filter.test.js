const assert = require('assert');
// Load the same filter used by the editor and Saved Typings without starting
// the browser UI or requiring an authenticated Supabase client.
const source = require('node:fs').readFileSync(require.resolve('../js/script.js'), 'utf8');
const { filterTypesBySelections, eliminationPercent } = require('node:vm').runInNewContext(
  source.slice(source.indexOf('const DEFAULT_COIN_DEFS'), source.indexOf('let viewMode')) +
  source.slice(source.indexOf('function filterTypesBySelections('), source.indexOf('function generateTypeLibrary(')) +
  '({ filterTypesBySelections, eliminationPercent })'
);

require('node:test')('loading and near-complete typings do not report a false 100%', () => {
  assert.strictEqual(eliminationPercent(0, 0), 0);
  assert.strictEqual(eliminationPercent(2048, 2048), 0);
  assert.strictEqual(eliminationPercent(2048, 1024), 50);
  assert.strictEqual(eliminationPercent(2048, 256), 88);
  for (const count of [8, 4, 2]) assert.strictEqual(eliminationPercent(2048, count), 99);
  assert.strictEqual(eliminationPercent(2048, 1), 100);
});

const types = [
  { name: 'Type 1', selections: { od: 'O', oiOe: 'Oe', diDe: 'De', ft: 'F', ns: 'N' } },
  { name: 'Type 2', selections: { od: 'O', oiOe: 'Oe', diDe: 'Di', ft: 'F', ns: 'S' } },
  { name: 'Type 3', selections: { od: 'D', oiOe: 'Oi', diDe: 'De', ft: 'T', ns: 'N' } }
];

const selections = { od: 'O', oiOe: 'Oe' };

const filtered = filterTypesBySelections(types, selections);

assert.strictEqual(filtered.length, 2);
assert.strictEqual(filtered[0].name, 'Type 1');
assert.strictEqual(filtered[1].name, 'Type 2');
assert.strictEqual(filterTypesBySelections(types, {}).length, 3);
assert.strictEqual(filterTypesBySelections(types, { od: '__mid_left__' }).length, 2);
assert.strictEqual(filterTypesBySelections(types, { od: '__mid_center__' }).length, 3);
console.log('filter test passed');
