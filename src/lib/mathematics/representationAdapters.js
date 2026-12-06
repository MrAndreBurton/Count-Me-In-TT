import { foundationRepresentations, higherLevelRepresentations } from '../../data/mathematics/dictionaryRepresentations.js';
import { validateRepresentation } from './validateRepresentation.js';

// Pass only the collection already filtered by the existing Dictionary access gate.
// This is a presentation guard, not a server-side authorisation boundary.
export function getFoundationRepresentation(termId, authorisedTerms) {
  if (typeof termId !== 'string' || !Array.isArray(authorisedTerms)) return null;
  if (!authorisedTerms.some(term => term?.id === termId)) return null;
  if (!Object.hasOwn(foundationRepresentations, termId)) return null;
  const result = validateRepresentation(foundationRepresentations[termId]);
  return result.ok ? result.value : null;
}

// Call only with items returned by the existing authenticated Dictionary loader.
// Exact snapshots fail closed on content changes; this is not an access boundary.
export function getHigherLevelRepresentation(level, releaseId, termId, section, authorisedTerms) {
  if (section !== 'example' || typeof termId !== 'string' || !Array.isArray(authorisedTerms)) return null;
  const expectedRelease = level === 2 ? 'LEVEL2-MATH-DICT-2026-09-FROZEN' : level === 3 ? 'LEVEL3-MATH-DICT-2026-08-FROZEN' : null;
  if (!expectedRelease || releaseId !== expectedRelease || !Object.hasOwn(higherLevelRepresentations, releaseId)) return null;
  const registry = higherLevelRepresentations[releaseId];
  if (!Object.hasOwn(registry, termId)) return null;
  const entry = registry[termId];
  const matches = authorisedTerms.filter(term => term?.termId === termId);
  if (matches.length !== 1) return null;
  const term = matches[0];
  if (term.exampleQuestionId !== entry.exampleQuestionId || term.example !== entry.exampleText || term.exampleExplanation !== entry.exampleExplanation) return null;
  const result = validateRepresentation(entry.representation);
  return result.ok ? result.value : null;
}
