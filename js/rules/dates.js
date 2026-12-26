// --- даты: везде строки ГГГГ-ММ-ДД ---
export const todayISO = (tz) => new Date().toLocaleDateString('sv-SE', tz ? { timeZone: tz } : undefined);
const ms = (iso) => Date.parse(iso + 'T00:00:00Z');
export const addDays = (iso, n) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const fmtDate = (iso, opts = { day: 'numeric', month: 'long' }) =>
  iso ? new Date(ms(iso)).toLocaleDateString('ru-RU', { ...opts, timeZone: 'UTC' }) : '';
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
}
export const days = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
