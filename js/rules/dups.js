// Поиск и объединение повторов. Ничего не хранит: возвращает, что с чем совпало.
import { alive, byId } from './records.js';
import { stageIndex } from './stages.js';
export const norm = (v) => String(v || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const blank = (v) => v === '' || v == null || (Array.isArray(v) && !v.length);
const groups = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (k) m.set(k, [...(m.get(k) || []), x]); } return [...m.values()].filter((g) => g.length > 1); };

// Разные записи одного вида: «Свадьба», «Свадебная съёмка», «Свадьбы». Сравниваются без слов «съёмка» и «фотосессия».
const SAME = [
  ['репортаж', 'репортажи', 'репортажная', 'репортажные', 'праздник', 'праздники', 'репортаж и праздник', 'репортаж и праздники'], ['свадьба', 'свадьбы', 'свадебная', 'свадебные'],
  ['love story', 'lovestory', 'лав стори', 'лавстори'], ['семья', 'семейная', 'семейные'], ['беременность', 'беременная', 'беременные'], ['портрет', 'портреты', 'портретная', 'портретные'],
  ['коммерция', 'коммерческая', 'коммерческие'], ['школа', 'школы', 'школы и сады', 'школа и сад', 'школы и садики'], ['прочее', 'другое', 'разное'],
];
export function typeKey(name) {
  const k = norm(name).replace(/[^a-zа-я0-9]+/g, ' ').replace(/(^| )(съемк|фотосесси|фотосъемк)[а-я]*(?= |$)/g, ' ').replace(/\s+/g, ' ').trim(), g = SAME.find((x) => x.includes(k));
  return g ? g[0] : k || norm(name);
}
// Виды: { from: старый id, to: оставшийся id }. Выбор одинаковый на всех устройствах.
export function typeMoves(d) {
  const best = new Map(), rank = (t) => [t.order == null ? 1 : 0, t.id];
  for (const t of alive(d.types)) { const k = typeKey(t.name), o = best.get(k); if (!o || String(rank(t)) < String(rank(o))) best.set(k, t); }
  return (d.types || []).map((t) => ({ from: t.id, to: (best.get(typeKey(t.name)) || t).id })).filter((x) => x.from !== x.to);
}
export const sameClients = (d) => groups(alive(d.clients), (c) => norm(c.name)).map((g) => g.sort((a, b) => (a.id < b.id ? -1 : 1)));

const imported = (s) => /^n2\d-/.test(s.id); // загружено из заметок
export function sameShoots(d) {
  const sure = [], maybe = [], used = new Set(), name = (s) => norm((byId(d.clients, s.clientId) || {}).name);
  const list = alive(d.shoots).filter((s) => s.date && !s.cancelled).sort((a, b) => imported(a) - imported(b) || (b.updatedAt || 0) - (a.updatedAt || 0));
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
    if (a.date !== b.date || used.has(a.id) || used.has(b.id) || (a.notDup || []).includes(b.id) || (b.notDup || []).includes(a.id)) return;
    if ((imported(a) && imported(b)) || (a.time && b.time && a.time !== b.time)) return;
    const price = !blank(a.price) && Number(a.price) === Number(b.price), who = name(a) && name(a) === name(b);

    if (who && (price || blank(a.price) || blank(b.price))) sure.push([a, b]); else if (who || price) maybe.push([a, b]); else return;
    used.add(b.id);
  }));
  return { sure, maybe };
}
// Пустые поля первой записи заполняются из второй, этап берётся более поздний. Оплаты не складываются.
export function joined(a, b) {
  const r = { id: a.id };
  for (const k of Object.keys(b)) if (!['id', 'updatedAt', 'createdOn', 'deleted', 'comments', 'stage'].includes(k) && blank(a[k]) && !blank(b[k])) r[k] = b[k];
  if (b.stage && stageIndex(b.stage) > stageIndex(a.stage)) r.stage = b.stage;
  if (b.comments && b.comments.length) r.comments = [...(a.comments || []), ...b.comments];
  return r;
}
export const dupCount = (d) => { const s = sameShoots(d); return sameClients(d).length + s.sure.length + s.maybe.length; };
