// Пометка к съёмке для списков и виды съёмок клиента для картотеки.
import { byId } from './records.js';
// Служебные пометки переноса из заметок («суммы в заметке нет», «дата примерная») не показываем.
const SERVICE = /заметк|сумм|примерн|провер|в таблице|похоже|определён|итого|расход|\d\s*(\$|€)|^~/i;
export const shootNote = (s) => [(s.about || '').trim().replace(/\s*\n\s*/g, ', '), commentNote(s)].filter(Boolean).join(', ');
const commentNote = (s) => (s.comments || []).flatMap((c) => (c.text || '').split(/\.\s+|\n/)).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x && !SERVICE.test(x)).join(', ');
// Виды съёмок клиента, свежие первыми. Ничего не додумываем: место и пометки сюда не попадают.
export function clientTypes(d, shoots) {
  const list = shoots.filter((s) => !s.cancelled).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1));
  return [...new Set(list.map((s) => (byId(d.types, s.typeId) || {}).name).filter(Boolean))].join(', ');
}
