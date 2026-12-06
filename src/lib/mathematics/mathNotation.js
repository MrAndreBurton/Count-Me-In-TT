import katex from 'katex';

// Only explicitly authored TeX is accepted; never infer TeX from prose.
export function renderMathNotation(latex, { displayMode = false, fallback = '' } = {}) {
  const text = typeof fallback === 'string' && fallback.trim() ? fallback : 'Mathematical notation unavailable.';
  if (typeof latex !== 'string' || !latex.trim() || latex.length > 4096) {
    return { ok: false, text };
  }
  try {
    const html = katex.renderToString(latex, {
      displayMode: displayMode === true,
      output: 'htmlAndMathml',
      throwOnError: true,
      strict: 'error',
      trust: false,
      maxExpand: 1000,
      maxSize: 20,
    });
    return { ok: true, html, text };
  } catch {
    return { ok: false, text };
  }
}
