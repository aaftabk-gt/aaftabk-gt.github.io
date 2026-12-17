/** Helpers for the `YYYY-MM` dates used in the content files. */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parse(value: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error(`Invalid date "${value}", expected YYYY-MM`);
  }
  return { year: Number(match[1]), month: Number(match[2]) };
}

/** `2021-05` → `May 2021` */
export function formatMonth(value: string): string {
  const { year, month } = parse(value);
  return `${MONTHS[month - 1]} ${year}`;
}

/** Whole months between two dates, counting both the start and end month. */
export function monthsBetween(start: string, end: string | null, today = new Date()): number {
  const s = parse(start);
  const e = end ? parse(end) : { year: today.getFullYear(), month: today.getMonth() + 1 };
  return Math.max(0, (e.year - s.year) * 12 + (e.month - s.month) + 1);
}

/** `29` → `2 yrs 5 mos` */
export function formatDuration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} yr${years === 1 ? '' : 's'}`);
  if (rest) parts.push(`${rest} mo${rest === 1 ? '' : 's'}`);
  return parts.join(' ') || '1 mo';
}

/** Display text for a period, e.g. `May 2021 – Present` or `Jun 2014`. */
export function formatPeriod(start: string | undefined, end: string | null | undefined): string {
  const endText = end === null ? 'Present' : end ? formatMonth(end) : '';
  if (!start) return endText;
  return `${formatMonth(start)} – ${endText}`;
}
