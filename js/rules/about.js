// Пометка к съёмке для списков и виды съёмок клиента для картотеки.
import { alive, byId } from './records.js';
import { norm } from './dups.js';
// Служебные пометки переноса из заметок («суммы в заметке нет», «дата примерная») не показываем.
const SERVICE = /заметк|сумм|примерн|провер|в таблице|похоже|определён|итого|расход|\d\s*(\$|€)|^~/i;
export const shootNote = (s) => [(s.about || '').trim().replace(/\s*\n\s*/g, ', '), commentNote(s)].filter(Boolean).join(', ');
const commentNote = (s) => (s.comments || []).flatMap((c) => (c.text || '').split(/\.\s+|\n/)).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x && !SERVICE.test(x)).join(', ');
// Название прежней карточки встаёт первой строкой описания, если его там ещё нет.
export const withName = (about, name) => { const text = (about || '').trim(), n = (name || '').trim(); return !n || norm(text).includes(norm(n)) ? text : [n, text].filter(Boolean).join('\n'); };
// Съёмки, где название убранной карточки осталось в поле «кто снимается»: у организации ему место в описании.
export function strayNames(d) {
  const gone = new Set(d.clients.filter((c) => c.deleted && c.name).map((c) => norm(c.name)));
  return alive(d.shoots).filter((s) => { const c = s.who && byId(d.clients, s.clientId); return c && c.kind === 'org' && gone.has(norm(s.who)) && !(c.people || []).some((p) => norm(p.name) === norm(s.who)); }).map((s) => ({ id: s.id, who: '', about: withName(s.about, s.who) }));
}
// Виды съёмок клиента, свежие первыми. Ничего не додумываем: место и пометки сюда не попадают.
export function clientTypes(d, shoots) {
  const list = shoots.filter((s) => !s.cancelled).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1));
  return [...new Set(list.map((s) => (byId(d.types, s.typeId) || {}).name).filter(Boolean))].join(', ');
}
