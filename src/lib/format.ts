const countFormat = new Intl.NumberFormat('en-US');

/** 41208 -> "41,208" */
export function formatCount(value: number): string {
  return countFormat.format(Math.max(0, Math.round(value)));
}

/** Bytes as "310 MB" or "12.4 GB". Uses 1,000-based units, as iOS Settings does. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const kb = bytes / 1000;
  const mb = kb / 1000;
  const gb = mb / 1000;
  if (gb >= 1) return `${gb >= 10 ? gb.toFixed(0) : gb.toFixed(1)} GB`;
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.max(1, Math.round(kb))} KB`;
}

/** "1 photo" / "2 photos" */
export function photos(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'photo' : 'photos'}`;
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** Milliseconds since 1970 as "Mar 12, 2024". */
export function formatDate(ms: number): string {
  return dateFormat.format(new Date(ms));
}
