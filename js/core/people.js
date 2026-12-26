// Клиент в формах: подсказки, поиск по имени, люди внутри пары или семьи. Общее для съёмок, дел и сертификатов.
import { html, field } from './ui.js';
import { alive, byId, norm } from '../rules/index.js';
import * as store from './store.js';
export const clientName = (d, id) => (byId(d.clients, id) || {}).name || '';
const label = (p, c) => `${p.name} (${c.name})`;
export const clientField = (d, title, name, id, o = {}) => html`${field(title, name, clientName(d, id) || o.text, { ph: 'Имя', list: 'people', ...o })}<datalist id="people">${alive(d.clients).flatMap((c) => [c.name, ...(c.people || []).map((p) => label(p, c))]).map((x) => html`<option value="${x}">`)}</datalist>`;
// { client, person } — точное совпадение; inside — человек с таким именем есть внутри чужой карточки.
export function findClient(d, text) {
  const n = norm(text), list = alive(d.clients); if (!n) return {};
  const client = list.find((c) => norm(c.name) === n); if (client) return { client };
  for (const c of list) for (const p of c.people || []) if (norm(label(p, c)) === n) return { client: c, person: p.name };
  return { inside: list.filter((c) => (c.people || []).some((p) => norm(p.name) === n)) };
}
// Находит клиента или создаёт нового. prevId: если имя в форме не меняли, остаётся тот же клиент, даже при тёзках.
export async function resolveClient(name, prevId) {
  const n = name.trim(), prev = byId(store.data.clients, prevId); if (!n) return '';
  if (prev && prev.name === n) return prev.id;
  return (findClient(store.data, n).client || await store.save('clients', { name: n })).id;
}
