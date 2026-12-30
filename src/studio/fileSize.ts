const UNITS = ['B', 'KB', 'MB', 'GB'];

/** "12 MB", "1.4 GB": a decimal only where it says something. */
export function fileSize(bytes: number): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 999.5 && unit < UNITS.length - 1) { value /= 1000; unit += 1; }
  return `${value < 10 && unit > 1 ? Number(value.toFixed(1)) : Math.round(value)} ${UNITS[unit]}`;
}
