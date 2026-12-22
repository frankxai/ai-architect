// Validates an intake against intake.schema.json. Supports only the keywords that file uses.
// Pure: runs in Node and in a browser.

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function checkNode(schema, value, at, errors) {
  if (schema.type) {
    const types = [].concat(schema.type);
    const actual = typeOf(value);
    const ok = types.includes(actual) || (actual === 'integer' && types.includes('number'));
    if (!ok || (actual === 'number' && !Number.isFinite(value))) {
      errors.push(`${at}: expected ${types.join(' or ')}`);
      return;
    }
  }
  if (value === null) return;
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${at}: must be one of ${schema.enum.join(', ')}`);
  if (schema.minLength !== undefined && value.trim().length < schema.minLength) errors.push(`${at}: too short`);
  if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${at}: must be at least ${schema.minimum}`);
  if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) errors.push(`${at}: must be above ${schema.exclusiveMinimum}`);
  if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${at}: must be at most ${schema.maximum}`);
  if (schema.properties) {
    if (typeOf(value) !== 'object') return;
    for (const key of schema.required || []) {
      if (!Object.hasOwn(value, key)) errors.push(`${at}.${key}: required (use null where the schema allows unknown)`);
    }
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(schema.properties, key)) errors.push(`${at}.${key}: unknown field`);
      else checkNode(schema.properties[key], value[key], `${at}.${key}`, errors);
    }
  }
}

export function validateIntake(schema, intake) {
  const errors = [];
  checkNode(schema, intake, 'intake', errors);
  return errors;
}

/** The same errors keyed by form field, in words for a person. */
export function fieldErrors(schema, intake) {
  const out = {};
  for (const error of validateIntake(schema, intake)) {
    const [, field, text] = error.match(/^intake\.([\w.]+): (.*)$/) || [];
    if (field) out[field] = text.replace(/^expected integer.*/, 'enter a whole number').replace(/^expected number.*/, 'enter a number');
  }
  return out;
}

/** Schema descriptions say null for JSON; on a form that is an empty box. */
export const formLabel = (text) => text.replace(/\bNull\b/g, 'Leave empty').replace(/\bnull\b/g, 'leave empty');
