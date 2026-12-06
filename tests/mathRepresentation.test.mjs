import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRepresentation, REPRESENTATION_TYPES } from '../src/lib/mathematics/validateRepresentation.js';
const valid = { version: 1, type: 'notation', context: 'dictionary', data: { latex: String.raw`\frac{3}{4}` }, fallback: '3/4' };
test('valid notation normalises display mode', () => {
  const result = validateRepresentation(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.data.displayMode, false);
  assert.notEqual(result.value.data, valid.data);
});
test('display mode is preserved', () => assert.equal(validateRepresentation({...valid, data: {...valid.data, displayMode: true}}).value.data.displayMode, true));
for (const [name, value] of [
  ['null', null], ['array', []], ['version', {...valid, version: 2}], ['unknown type', {...valid, type: 'html'}],
  ['challenge', {...valid, context: 'challenge'}], ['missing context', {...valid, context: undefined}],
  ['extra field', {...valid, answer: 42}], ['extra data', {...valid, data: {...valid.data, correct: 42}}],
  ['missing fallback', {...valid, fallback: ''}], ['oversized fallback', {...valid, fallback: 'x'.repeat(1001)}],
  ['empty latex', {...valid, data: {latex: ' '}}], ['oversized latex', {...valid, data: {latex: 'x'.repeat(4097)}}],
  ['wrong display type', {...valid, data: {...valid.data, displayMode: 'true'}}], ['raw payload', {representation_family: 'notation', representation_data: {formula: 'x'}}]
]) test(`rejects ${name}`, () => assert.equal(validateRepresentation(value).ok, false));
for (const type of REPRESENTATION_TYPES.filter(type => type !== 'notation')) test(`defers ${type}`, () => assert.equal(validateRepresentation({...valid, type}).reason, 'unsupported_type'));
