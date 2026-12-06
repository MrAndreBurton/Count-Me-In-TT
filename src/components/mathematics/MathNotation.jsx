import { useMemo } from 'react';
import 'katex/dist/katex.min.css';
import './MathNotation.css';
import { renderMathNotation } from '../../lib/mathematics/mathNotation.js';

export default function MathNotation({ latex, displayMode = false, fallback = '' }) {
  const result = useMemo(() => renderMathNotation(latex, { displayMode, fallback }), [latex, displayMode, fallback]);
  const Tag = displayMode ? 'div' : 'span';
  const className = `cm-math-notation${displayMode ? ' cm-math-notation--display' : ''}`;
  if (!result.ok) return <Tag className={`${className} cm-math-notation--fallback`}>{result.text}</Tag>;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: result.html }} />;
}
