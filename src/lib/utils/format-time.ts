/** Formats a position in seconds as `m:ss`, e.g. 61 → `1:01`. */
export function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
