import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMathNotation } from '../src/lib/mathematics/mathNotation.js';

const expressions = [
  String.raw`\frac{3}{4}+\frac{2}{5}`, String.raw`2\frac{3}{5}`,
  '2^{x+1}=16', String.raw`\sqrt{72}=6\sqrt{2}`,
  String.raw`\frac{x+2}{x-3}`, String.raw`\frac{-b\pm\sqrt{b^2-4ac}}{2a}`,
  String.raw`\begin{pmatrix}2&3\\4&5\end{pmatrix}`,
  String.raw`\begin{pmatrix}3\\-4\end{pmatrix}`,
  String.raw`\sin\theta=\frac{3}{5}`, String.raw`A\cap B=\{2,4\}`,
  String.raw`-3\leq x<5`, String.raw`f^{-1}(x)=\frac{x-3}{2}`,
];
for (const latex of expressions) {
  test(`renders ${latex}`, () => {
    const result = renderMathNotation(latex);
    assert.equal(result.ok, true);
    assert.match(result.html, /<math\b/);
    assert.match(result.html, /katex-html/);
  });
}
test('display mode', () => {
  assert.match(renderMathNotation('x=2', { displayMode: true }).html, /katex-display/);
});
test('invalid and missing input falls back', () => {
  for (const input of [null, undefined, 3, {}, '', ' ', String.raw`\frac{1`, 'x'.repeat(4097)]) {
    assert.deepEqual(renderMathNotation(input, { fallback: 'Original text' }), { ok: false, text: 'Original text' });
  }
});
test('untrusted commands do not create active links or images', () => {
  for (const latex of [String.raw`\href{javascript:alert(1)}{x}`, String.raw`\includegraphics{https://example.com/a.png}`]) {
    const result = renderMathNotation(latex);
    if (result.ok) assert.doesNotMatch(result.html, /<(?:a|img)\b/i);
    else assert.equal(typeof result.text, 'string');
  }
});
