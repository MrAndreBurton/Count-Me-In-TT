export const REPRESENTATION_VERSION = 1;
export const REPRESENTATION_TYPES = Object.freeze(['notation', 'matrix', 'geometry', 'coordinate_grid', 'graph', 'table', 'mapping', 'number_line', 'fraction_model']);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const only = (value, keys) => Object.keys(value).every(key => keys.includes(key));
const fail = reason => ({ ok: false, reason });

// Internal, explicitly authored Dictionary contract; not a raw database adapter.
export function validateRepresentation(value) {
  if (!record(value)) return fail('invalid_record');
  if (value.version !== REPRESENTATION_VERSION) return fail('unsupported_version');
  if (!REPRESENTATION_TYPES.includes(value.type)) return fail('unknown_type');
  if (!only(value, ['version', 'type', 'context', 'data', 'fallback'])) return fail('unexpected_field');
  if (value.context !== 'dictionary') return fail('unsupported_context');
  if (!text(value.fallback, 1000)) return fail('invalid_fallback');
  if (value.type !== 'notation') return fail('unsupported_type');
  const data = value.data;
  if (!record(data) || !only(data, ['latex', 'displayMode']) || !text(data.latex, 4096)) return fail('invalid_data');
  if (data.displayMode !== undefined && typeof data.displayMode !== 'boolean') return fail('invalid_data');
  return { ok: true, value: { version: 1, type: 'notation', context: 'dictionary', fallback: value.fallback, data: { latex: data.latex, displayMode: data.displayMode === true } } };
}
