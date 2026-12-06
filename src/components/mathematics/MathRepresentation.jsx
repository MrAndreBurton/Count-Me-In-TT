import MathNotation from './MathNotation.jsx';
import { validateRepresentation } from '../../lib/mathematics/validateRepresentation.js';

export default function MathRepresentation({ representation, fallback = '' }) {
  const result = validateRepresentation(representation);
  if (!result.ok) {
    return <span className="cm-math-notation--fallback">{typeof fallback === 'string' && fallback.trim() ? fallback : 'Mathematical representation unavailable.'}</span>;
  }
  const { data, fallback: notationFallback } = result.value;
  return <MathNotation latex={data.latex} displayMode={data.displayMode} fallback={notationFallback} />;
}
