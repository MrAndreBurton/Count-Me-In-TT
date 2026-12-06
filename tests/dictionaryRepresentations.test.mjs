import test from 'node:test';
import assert from 'node:assert/strict';
import { foundationRepresentations } from '../src/data/mathematics/dictionaryRepresentations.js';
import { getFoundationRepresentation } from '../src/lib/mathematics/representationAdapters.js';
import { mathLanguageTerms } from '../src/data/mathLanguageTerms.js';
import { validateRepresentation } from '../src/lib/mathematics/validateRepresentation.js';
const free = mathLanguageTerms.filter(t => t.accessLevel === 'Free');
test('Foundation inventory unchanged', () => {
  assert.equal(mathLanguageTerms.length, 200);
  assert.equal(free.length, 50);
  assert.equal(mathLanguageTerms.filter(t => t.accessLevel === 'Paid').length, 150);
});
test('ten registry IDs match source records and access classifications', () => {
  assert.equal(Object.keys(foundationRepresentations).length, 10);
  for (const id of Object.keys(foundationRepresentations)) {
    const term = mathLanguageTerms.find(t => t.id === id);
    assert.ok(term, id);
    assert.equal(term.accessLevel, id === 'sum-003' ? 'Free' : 'Paid');
  }
});
for (const [id, representation] of Object.entries(foundationRepresentations)) {
  test(`valid authorised representation: ${id}`, () => {
    assert.equal(validateRepresentation(representation).ok, true);
    assert.deepEqual(getFoundationRepresentation(id, mathLanguageTerms), representation);
    assert.equal(Boolean(getFoundationRepresentation(id, free)), id === 'sum-003');
  });
}
test('missing, unauthorised and inherited keys return null', () => {
  for (const id of ['unknown', 'constructor', '__proto__', 'perimeter-111', null]) assert.equal(getFoundationRepresentation(id, mathLanguageTerms), null);
  for (const terms of [[], null, undefined, {}, [null]]) assert.equal(getFoundationRepresentation('sum-003', terms), null);
});
test('registry is immutable and adapter returns independent normalised data', () => {
  const a = getFoundationRepresentation('sum-003', free);
  a.data.latex = 'changed';
  assert.equal(getFoundationRepresentation('sum-003', free).data.latex, '24+35+16=75');
  assert.ok(Object.isFrozen(foundationRepresentations['sum-003'].data));
});
