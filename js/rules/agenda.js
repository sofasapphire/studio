// События календаря: съёмки и дела одним списком, время в минутах от начала дня.
import { alive, byId, SHOOT_COLOR } from './records.js';
import { num } from './money.js';
import { contentItems, formatName, CONTENT_COLOR } from './content.js';
import { kindOf, kindColor } from './tasks.js';
const mins = (t) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
export const FILTERS = [['all', 'Все'], ['shoots', 'Съёмки'], ['meeting', 'Встречи'], ['personal', 'Личное']];
export function eventsOf(d, from, to, filter = 'all') {
  const inside = (x) => x.date && x.date >= from && x.date <= to, out = [];
  if (filter === 'all' || filter === 'shoots') for (const s of alive(d.shoots)) if (!s.cancelled && inside(s)) {
    const t = byId(d.types, s.typeId);
    out.push({ id: s.id, shoot: s, date: s.date, time: s.time || '', start: mins(s.time), len: (num(s.hours) || 1) * 60, known: num(s.hours) > 0, title: (byId(d.clients, s.clientId) || {}).name || 'Съёмка', sub: t ? t.name : '', color: SHOOT_COLOR, href: `#/shoot/${s.id}`, group: 'Съёмки' });
  }
  if (filter !== 'shoots') for (const t of alive(d.tasks)) if (inside(t) && (filter === 'all' || kindOf(t) === filter)) {
    out.push({ id: t.id, task: t, date: t.date, time: t.time || '', start: mins(t.time), len: num(t.mins) || 30, known: num(t.mins) > 0, title: t.title, sub: (byId(d.clients, t.clientId) || {}).name || '', color: kindColor(d, kindOf(t)), href: `#/task/${t.id}`, group: kindOf(t) === 'personal' ? 'Личное' : 'Дела', done: !!t.done });
  }
  if (filter === 'all') for (const x of contentItems(d)) if (inside(x)) out.push({ id: `${x.post.id}/${x.step ? x.step.id : ''}`, date: x.date, time: x.time || '', start: mins(x.time), len: 30, known: false, title: x.title, sub: formatName(x.post.format), color: CONTENT_COLOR, href: `#/post/${x.post.id}`, group: 'Контент', done: x.done });
  return out.sort((a, b) => (a.date + (a.time || '0') < b.date + (b.time || '0') ? -1 : 1));
}
// Сколько часов занято: только там, где длительность указана.
export function busy(list) {
  const m = new Map(); for (const e of list) if (e.known) m.set(e.group, (m.get(e.group) || 0) + e.len);
  return [...m].map(([name, v]) => [name, Math.round(v / 6) / 10]);
}
// Пересекающиеся события встают рядом: col — номер полосы, cols — сколько полос.
export function lanes(list) {
  const items = list.filter((e) => e.start !== null).sort((a, b) => a.start - b.start || b.len - a.len).map((e) => ({ ...e, end: Math.min(1440, e.start + Math.max(30, e.len)) }));
  let group = [], until = -1; const out = [];
  const close = () => { const n = Math.max(0, ...group.map((e) => e.col + 1)); group.forEach((e) => { e.cols = n; }); out.push(...group); group = []; };
  for (const e of items) { if (e.start >= until) { close(); until = -1; } let c = 0; while (group.some((x) => x.col === c && x.end > e.start)) c += 1; e.col = c; group.push(e); until = Math.max(until, e.end); }
  close(); return out;
}
