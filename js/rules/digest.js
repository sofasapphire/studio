import { reminders } from './reminders.js';
import { fmtDate } from './dates.js';

// --- утреннее сообщение бота ---
export function digest(d, today) {
  // О постоянных клиентах бот пишет раз в неделю, по понедельникам.
  const list = reminders(d, today).filter((r) => r.kind !== 'write' || new Date(today + 'T00:00:00Z').getUTCDay() === 1);
  if (!list.length) return '';
  const icon = { 3: '🔴', 2: '🟣', 1: '⚪️' };
  return `Доброе утро! На ${fmtDate(today)}:\n\n` + list.map((r) => `${icon[r.level]} ${r.name}: ${r.title}`).join('\n');
}
