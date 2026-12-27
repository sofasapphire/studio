// Клиент в формах: подсказки, поиск по имени, люди внутри пары или семьи. Общее для съёмок, дел и сертификатов.
import { html, field } from './ui.js';
import { alive, byId, norm, clientKind, clientTypes, CLIENT_KINDS } from '../rules/index.js';
import * as store from './store.js';
export const clientName = (d, id) => (byId(d.clients, id) || {}).name || '';
const label = (p, c) => `${p.name} (${c.name})`;
// Выбранная подсказка: при тёзках в форму попадает именно та карточка, по которой нажали.
const chosen = new Map();
export const choose = (c) => chosen.set(norm(c.name), c.id);
export const forgetChosen = () => chosen.clear();
const typeNames = (d, c) => clientTypes(d, alive(d.shoots).filter((s) => s.clientId === c.id));
// Подсказки по картотеке: клиенты, пары и организации. Сначала те, чьё имя начинается с введённого. Рисует core/suggest.js.
export function peopleMatches(d, text, max) {
  const words = norm(text).split(' ').filter(Boolean); if (!words.length) return { list: [], more: 0 };
  const has = (v) => words.every((w) => norm(v).includes(w)), starts = (v) => norm(v).startsWith(words[0]), out = [];
  for (const c of alive(d.clients)) {
    const p = !has(c.name) && (c.people || []).find((x) => has(x.name)); if (!p && !has(c.name)) continue;
    out.push({ client: c, value: p ? label(p, c) : c.name, title: c.name, first: starts(p ? p.name : c.name), person: p });
  }
  out.sort((a, b) => b.first - a.first || a.title.localeCompare(b.title, 'ru'));
  return { more: Math.max(0, out.length - max), list: out.slice(0, max).map((x) => ({ ...x, sub: [CLIENT_KINDS.find(([k]) => k === clientKind(x.client))[1], x.person && x.person.name, typeNames(d, x.client)].filter(Boolean).join(' · ') })) };
}
export const clientField = (d, title, name, id, o = {}) => html`${field(title, name, clientName(d, id) || o.text, { ph: 'Начни вводить имя', people: true, ...o })}`;
// Рекомендатель по имени: { id } или { error }. Новых клиентов не создаёт, чтобы опечатка не стала карточкой.
export function findReferrer(d, text, selfId, prevId) {
  const n = norm(text); if (!n) return { id: '' }; if (prevId && norm(clientName(d, prevId)) === n) return { id: prevId };
  const hit = findClient(d, text), c = hit.client || (hit.inside && hit.inside.length === 1 && hit.inside[0]);
  return !c ? { error: 'Такого клиента нет в картотеке. Выбери имя из списка' } : c.id === selfId ? { error: 'Здесь нужен другой клиент' } : { id: c.id };
}
// { client, person } — точное совпадение; inside — человек с таким именем есть внутри чужой карточки.
export function findClient(d, text) {
  const n = norm(text), list = alive(d.clients); if (!n) return {};
  const same = list.filter((c) => norm(c.name) === n), client = same.find((c) => c.id === chosen.get(n)) || same[0]; if (client) return { client };
  for (const c of list) for (const p of c.people || []) if (norm(label(p, c)) === n) return { client: c, person: p.name };
  return { inside: list.filter((c) => (c.people || []).some((p) => norm(p.name) === n)) };
}
// Находит клиента или создаёт нового. prevId: если имя в форме не меняли, остаётся тот же клиент, даже при тёзках.
export async function resolveClient(name, prevId) {
  const n = name.trim(), prev = byId(store.data.clients, prevId); if (!n) return '';
  if (prev && prev.name === n) return prev.id;
  return (findClient(store.data, n).client || await store.save('clients', { name: n })).id;
}
