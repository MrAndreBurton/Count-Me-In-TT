import { foundationRepresentations } from '../../data/mathematics/dictionaryRepresentations.js';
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
