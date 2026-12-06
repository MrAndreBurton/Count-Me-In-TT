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

// Verified Dictionary example snapshots; never use raw Challenge payloads.
const example = (exampleQuestionId, exampleText, exampleExplanation, latex, fallback) => Object.freeze({ exampleQuestionId, exampleText, exampleExplanation, representation: notation(latex, fallback) });
export const higherLevelRepresentations = Object.freeze({
  "LEVEL2-MATH-DICT-2026-09-FROZEN": Object.freeze({
    "L2-063": example("L2-ALG-018", "2x + 3 = 11", "2x + 3 = 11 states that two expressions are equal.", "2x+3=11", "2x + 3 = 11"),
    "L2-095": example("L2-SRF-054", "2", "Gradient = rise/run = 6/3 = 2.", "m=\\frac{6}{3}=2", "Gradient = 6/3 = 2"),
    "L2-069": example("L2-ALG-040", "x + 3 > 7", "The symbol > makes x + 3 > 7 an inequality.", "x+3>7", "x + 3 > 7"),
    "L2-126": example("L2-GEO-077", "6² + 8² = c²", "For a right triangle, the sum of the squares of the legs equals the square of the hypotenuse.", "6^2+8^2=c^2", "6 squared + 8 squared = c squared"),
  }),
  "LEVEL3-MATH-DICT-2026-08-FROZEN": Object.freeze({
    "L3-083": example("L3-F-003", "[[1,2,3],[4,5,6]]", "It has 2 rows and 3 columns.", "\\begin{pmatrix}1&2&3\\\\4&5&6\\end{pmatrix}", "Matrix: row 1: 1, 2, 3; row 2: 4, 5, 6."),
    "L3-072": example("L3-E-003", "5", "|v|=√(3²+4²)=5.", "|\\vec{v}|=\\sqrt{3^2+4^2}=5", "Magnitude = square root of (3 squared + 4 squared) = 5"),
    "L3-062": example("L3-D-003", "060°", "Three-digit bearings use leading zeros when necessary: 060°.", "060^\\circ", "Bearing 060 degrees"),
    "L3-042": example("L3-C-012", "(5,7)", "Average corresponding coordinates: ((2+8)/2,(4+10)/2)=(5,7).", "\\left(\\frac{2+8}{2},\\frac{4+10}{2}\\right)=(5,7)", "Midpoint: ((2+8)/2, (4+10)/2) = (5,7)"),
    "L3-045": example("L3-C-026", "f(x)=x²−4x+3", "The highest power of x is 2.", "f(x)=x^2-4x+3", "f(x) = x squared minus 4x plus 3"),
  }),
});
