// Коротко, что это была за съёмка: для картотеки и списков в финансах.
import { byId } from './records.js';
// Служебные пометки переноса из заметок («суммы в заметке нет», «дата примерная») в описание не берём.
const SERVICE = /заметк|сумм|примерн|провер|в таблице|похоже|определён|итого|расход|\d\s*(\$|€)|^~/i;
export const shootNote = (s) => (s.comments || []).flatMap((c) => (c.text || '').split(/\.\s+|\n/)).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x && !SERVICE.test(x)).join(', ');
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
// Описание клиента: своё, а если его нет — виды съёмок (свежие первыми), место и пометка последней.
export function clientAbout(d, c, shoots) {
  if (c.about) return c.about;
  const list = shoots.filter((s) => !s.cancelled).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1)); if (!list.length) return '';
  const types = [...new Set(list.map((s) => (byId(d.types, s.typeId) || {}).name).filter(Boolean))], found = list.find((s) => shootNote(s) || s.place) || {};
  return cut([types.slice(0, 3).join(', '), shootNote(found), found.place && !shootNote(found).includes(found.place) ? found.place : ''].filter(Boolean).join(' · '), 90);
}
