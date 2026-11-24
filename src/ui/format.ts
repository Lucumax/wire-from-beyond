// Display formats for the plain zone. Pure text operations: no Date, no time zone, no locale.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The core's ISO value date "2026-11-05" shown as "5 Nov 2026". Any other text is returned unchanged. */
export function plainDate(iso: string): string {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number.parseInt(m[2] as string, 10) - 1];
  if (!month) return iso;
  return `${Number.parseInt(m[3] as string, 10)} ${month} ${m[1]}`;
}
