import test from 'node:test';
import assert from 'node:assert/strict';
import { getHigherLevelRepresentation } from '../src/lib/mathematics/representationAdapters.js';
import { higherLevelRepresentations, foundationRepresentations } from '../src/data/mathematics/dictionaryRepresentations.js';
import { validateRepresentation } from '../src/lib/mathematics/validateRepresentation.js';
// Independent snapshots of the audited database examples, not live RPC calls.
const fixtures = [{"level": 2, "releaseId": "LEVEL2-MATH-DICT-2026-09-FROZEN", "termId": "L2-063", "exampleQuestionId": "L2-ALG-018", "example": "2x + 3 = 11", "exampleExplanation": "2x + 3 = 11 states that two expressions are equal.", "latex": "2x+3=11", "fallback": "2x + 3 = 11"}, {"level": 2, "releaseId": "LEVEL2-MATH-DICT-2026-09-FROZEN", "termId": "L2-095", "exampleQuestionId": "L2-SRF-054", "example": "2", "exampleExplanation": "Gradient = rise/run = 6/3 = 2.", "latex": "m=\\frac{6}{3}=2", "fallback": "Gradient = 6/3 = 2"}, {"level": 2, "releaseId": "LEVEL2-MATH-DICT-2026-09-FROZEN", "termId": "L2-069", "exampleQuestionId": "L2-ALG-040", "example": "x + 3 > 7", "exampleExplanation": "The symbol > makes x + 3 > 7 an inequality.", "latex": "x+3>7", "fallback": "x + 3 > 7"}, {"level": 2, "releaseId": "LEVEL2-MATH-DICT-2026-09-FROZEN", "termId": "L2-126", "exampleQuestionId": "L2-GEO-077", "example": "6² + 8² = c²", "exampleExplanation": "For a right triangle, the sum of the squares of the legs equals the square of the hypotenuse.", "latex": "6^2+8^2=c^2", "fallback": "6 squared + 8 squared = c squared"}, {"level": 3, "releaseId": "LEVEL3-MATH-DICT-2026-08-FROZEN", "termId": "L3-083", "exampleQuestionId": "L3-F-003", "example": "[[1,2,3],[4,5,6]]", "exampleExplanation": "It has 2 rows and 3 columns.", "latex": "\\begin{pmatrix}1&2&3\\\\4&5&6\\end{pmatrix}", "fallback": "Matrix: row 1: 1, 2, 3; row 2: 4, 5, 6."}, {"level": 3, "releaseId": "LEVEL3-MATH-DICT-2026-08-FROZEN", "termId": "L3-072", "exampleQuestionId": "L3-E-003", "example": "5", "exampleExplanation": "|v|=√(3²+4²)=5.", "latex": "|\\vec{v}|=\\sqrt{3^2+4^2}=5", "fallback": "Magnitude = square root of (3 squared + 4 squared) = 5"}, {"level": 3, "releaseId": "LEVEL3-MATH-DICT-2026-08-FROZEN", "termId": "L3-062", "exampleQuestionId": "L3-D-003", "example": "060°", "exampleExplanation": "Three-digit bearings use leading zeros when necessary: 060°.", "latex": "060^\\circ", "fallback": "Bearing 060 degrees"}, {"level": 3, "releaseId": "LEVEL3-MATH-DICT-2026-08-FROZEN", "termId": "L3-042", "exampleQuestionId": "L3-C-012", "example": "(5,7)", "exampleExplanation": "Average corresponding coordinates: ((2+8)/2,(4+10)/2)=(5,7).", "latex": "\\left(\\frac{2+8}{2},\\frac{4+10}{2}\\right)=(5,7)", "fallback": "Midpoint: ((2+8)/2, (4+10)/2) = (5,7)"}, {"level": 3, "releaseId": "LEVEL3-MATH-DICT-2026-08-FROZEN", "termId": "L3-045", "exampleQuestionId": "L3-C-026", "example": "f(x)=x²−4x+3", "exampleExplanation": "The highest power of x is 2.", "latex": "f(x)=x^2-4x+3", "fallback": "f(x) = x squared minus 4x plus 3"}];
const lookup = (f, items = [f], section = 'example') => getHigherLevelRepresentation(f.level, f.releaseId, f.termId, section, items);
for (const f of fixtures) {
  test(`verified example ${f.termId}`, () => {
    const result = lookup(f);
    assert.ok(result);
    assert.equal(result.data.latex, f.latex);
    assert.equal(result.fallback, f.fallback);
    assert.equal(validateRepresentation(result).ok, true);
  });
}
const f = fixtures[0];
test('inventory and frozen registry', () => {
  assert.equal(Object.keys(foundationRepresentations).length, 10);
  assert.deepEqual(Object.values(higherLevelRepresentations).map(r => Object.keys(r).length), [4, 5]);
  assert.ok(Object.isFrozen(higherLevelRepresentations));
  for (const registry of Object.values(higherLevelRepresentations)) {
    assert.ok(Object.isFrozen(registry));
    for (const entry of Object.values(registry)) {
      assert.ok(Object.isFrozen(entry));
      assert.ok(Object.isFrozen(entry.representation));
      assert.ok(Object.isFrozen(entry.representation.data));
    }
  }
});
test('rejects missing, malformed and duplicate collections', () => {
  for (const items of [[], null, {}, [null], [f, f], [{ id: f.termId }]]) assert.equal(lookup(f, items), null);
});
test('rejects wrong level and release', () => {
  for (const changes of [{level:3}, {level:'2'}, {releaseId:'future'}, {releaseId:'__proto__'}]) assert.equal(lookup({...f,...changes}), null);
});
test('rejects changed source question, text or explanation', () => {
  for (const field of ['exampleQuestionId','example','exampleExplanation']) assert.equal(lookup(f,[{...f,[field]:'changed'}]), null);
});
test('rejects other sections including Challenge', () => {
  for (const section of ['meaning','challenge','completion',null]) assert.equal(lookup(f,[f],section), null);
});
test('rejects unknown, inherited and deferred term IDs', () => {
  for (const termId of ['unknown','constructor','__proto__','L2-032']) assert.equal(lookup({...f,termId}), null);
});
test('returns independent data without mutating source', () => {
  const item = Object.freeze({...f});
  const result = lookup(item);
  result.data.latex = 'changed';
  assert.equal(lookup(item).data.latex, f.latex);
});
