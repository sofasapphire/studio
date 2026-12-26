// Поле «клиент» с подсказками и поиск клиента по имени: общее для съёмок, задач и сертификатов.
import { html, field } from './ui.js';
import { alive, byId, norm } from '../rules/index.js';
import * as store from './store.js';
export const clientName = (d, id) => (byId(d.clients, id) || {}).name || '';
export const clientField = (d, label, name, id, o = {}) => html`${field(label, name, clientName(d, id), { ph: 'Имя', list: 'people', ...o })}${o.noList ? '' : html`<datalist id="people">${alive(d.clients).map((x) => html`<option value="${x.name}">`)}</datalist>`}`;
// Находит клиента или создаёт нового. prevId: если имя в форме не меняли, остаётся тот же клиент, даже при тёзках.
export async function resolveClient(name, prevId) {
  const n = name.trim(), prev = byId(store.data.clients, prevId); if (!n) return '';
  if (prev && prev.name === n) return prev.id;
  return (alive(store.data.clients).find((x) => norm(x.name) === norm(n)) || await store.save('clients', { name: n })).id;
}
