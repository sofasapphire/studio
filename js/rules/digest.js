import { reminders } from './reminders.js';
import { fmtDate } from './dates.js';

// --- утреннее сообщение бота ---
export function digest(d, today) {
  const list = reminders(d, today);
  if (!list.length) return '';
  const icon = { 3: '🔴', 2: '🟣', 1: '⚪️' };
  return `Доброе утро! На ${fmtDate(today)}:\n\n` + list.map((r) => `${icon[r.level]} ${r.name}: ${r.title}`).join('\n');
}
