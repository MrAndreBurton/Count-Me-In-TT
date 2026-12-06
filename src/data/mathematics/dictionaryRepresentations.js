// Curated educational examples, not assessment payloads or access entitlements.
const notation = (latex, fallback) => Object.freeze({ version: 1, type: 'notation', context: 'dictionary', data: Object.freeze({ latex, displayMode: true }), fallback });
export const foundationRepresentations = Object.freeze({
  'sum-003': notation('24+35+16=75', '24 + 35 + 16 = 75'),
  'fraction-076': notation('\\frac{3}{4}', '3/4'),
  'numerator-077': notation('\\frac{\\boxed{3}}{5}', 'In 3/5, the numerator is 3.'),
  'denominator-078': notation('\\frac{3}{\\boxed{5}}', 'In 3/5, the denominator is 5.'),
  'unit-fraction-081': notation('\\frac{1}{6}', '1/6'),
  'equivalent-fraction-082': notation('\\frac{1}{2}=\\frac{2}{4}', '1/2 = 2/4'),
  'proper-fraction-085': notation('\\frac{3}{7}<1', '3/7 is less than 1.'),
  'improper-fraction-086': notation('\\frac{7}{4}>1', '7/4 is greater than 1.'),
  'fraction-of-a-number-088': notation('\\frac{3}{4}\\times20=15', '3/4 of 20 = 15'),
  'common-denominator-102': notation('\\frac{1}{3}+\\frac{1}{6}=\\frac{2}{6}+\\frac{1}{6}=\\frac{3}{6}=\\frac{1}{2}', '1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2'),
});
