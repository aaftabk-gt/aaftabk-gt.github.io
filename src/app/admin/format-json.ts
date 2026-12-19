/**
 * Formats JSON the way the content files are written (Prettier's JSON style, 100 columns):
 * an array or object whose members are all simple values stays on one line when it fits,
 * anything else is expanded one member per line. Keeps admin commits as small diffs.
 */
export function formatJson(value: unknown, width = 100): string {
  return print(value, '', 0, width) + '\n';
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function isSimple(value: unknown): boolean {
  return value === null || typeof value !== 'object';
}

/** @param used characters already on the line before this value (indent, key, etc.) */
function print(value: unknown, indent: string, used: number, width: number): string {
  if (isSimple(value)) return JSON.stringify(value);

  const inner = indent + '  ';
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    if (value.every(isSimple)) {
      const flat = `[${value.map((v) => JSON.stringify(v)).join(', ')}]`;
      // +1 leaves room for a trailing comma.
      if (used + flat.length + 1 <= width) return flat;
    }
    const items = value.map((v) => inner + print(v, inner, inner.length, width));
    return `[\n${items.join(',\n')}\n${indent}]`;
  }

  const entries = Object.entries(value as Record<string, Json>).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return '{}';
  if (entries.every(([, v]) => isSimple(v))) {
    const flat = `{ ${entries.map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')} }`;
    if (used + flat.length + 1 <= width) return flat;
  }
  const lines = entries.map(([k, v]) => {
    const key = `${JSON.stringify(k)}: `;
    return inner + key + print(v, inner, inner.length + key.length, width);
  });
  return `{\n${lines.join(',\n')}\n${indent}}`;
}
