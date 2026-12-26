// Организации (client.kind = 'org'): ритм съёмок и когда пора написать.
import { alive } from './records.js';
import { atLeast } from './stages.js';
import { moneyOf } from './money.js';
import { daysBetween } from './dates.js';
export const CLIENT_KINDS = [['person', 'Клиент'], ['pair', 'Пара'], ['org', 'Организация']];
export const clientKind = (c) => c.kind || 'person';
export function rhythmOf(d, c, today) {
  const mine = alive(d.shoots).filter((s) => s.clientId === c.id && !s.cancelled && s.date), past = mine.filter((s) => s.date <= today && atLeast(s, 'shot'));
  const dates = [...new Set(past.map((s) => s.date))].sort(), gaps = dates.slice(1).map((x, i) => daysBetween(dates[i], x)).slice(-12).sort((a, b) => a - b);
  const every = Number(c.everyDays) || (gaps.length ? Math.max(7, gaps[Math.floor(gaps.length / 2)]) : 0), last = dates.at(-1) || '', next = mine.map((s) => s.date).filter((x) => x > today).sort()[0] || '';
  const since = last ? daysBetween(last, today) : null, touched = c.contactedOn ? daysBetween(c.contactedOn, today) : null;
  let state = 'none';
  if (next) state = 'planned'; else if (every && since !== null) state = since > Math.max(90, every * 4) ? 'sleep' : since > Math.max(every * 1.25, every + 5) ? (touched !== null && touched < every ? 'wrote' : 'late') : 'ok';
  const year = today.slice(0, 4), sum = (l) => l.reduce((a, s) => a + moneyOf(s).net, 0);
  return { count: past.length, sum: sum(past), yearCount: past.filter((s) => s.date.startsWith(year)).length, yearSum: sum(past.filter((s) => s.date.startsWith(year))), every, last, next, since, state };
}
export const ORG_STATES = { planned: 'Съёмка назначена', ok: 'Всё по графику', late: 'Пора написать', wrote: 'Ждём ответа', sleep: 'Давно не было', none: 'Мало данных' };
// Частые заказчики, которых ещё не отметили организацией. no: те, у кого нажато «Нет».
export function orgCandidates(d, no = false) {
  const n = new Map(); for (const s of alive(d.shoots)) if (!s.cancelled) n.set(s.clientId, (n.get(s.clientId) || 0) + 1);
  return alive(d.clients).filter((c) => clientKind(c) === 'person' && !!c.notOrg === no && (n.get(c.id) || 0) >= 3).map((c) => ({ c, n: n.get(c.id) })).sort((a, b) => b.n - a.n);
}
