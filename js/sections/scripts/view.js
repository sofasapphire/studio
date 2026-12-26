import { html, head, field, select, empty } from '../../core/ui.js';
import { clientField } from '../../core/people.js';
import { alive, typesOf, byId, atLeast, fillScript, norm, num, scriptsOf, scriptsFor, settingsOf, SCRIPT_STAGES, BEFORE } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const VARS = '{имя} {дата} {время} {место} {вид} {пакет} {состав} {часы} {цена} {предоплата} {остаток} {скидка} {ссылка} {хранение} {срок}';
const typeOptions = (d, all) => [['', all], ...typesOf(d).map((t) => [t.id, t.name])];
const newest = (d, clientId) => alive(d.shoots).filter((s) => s.clientId === clientId && !s.cancelled).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1));
// На экране один этап: тексты целиком, под ними переход к следующему. st — что выбрано, хранится в index.js.
export function startTalk(d, q) {
  const types = typesOf(d), c = byId(d.clients, q.get('client')), pack = byId(d.packages, q.get('pack')), last = c && newest(d, c.id)[0];
  return { type: (byId(types, q.get('type')) || byId(types, pack && pack.typeId) || byId(types, last && last.typeId) || types[0] || { id: '' }).id, client: c ? c.name : '', clientId: c ? c.id : '', hours: pack ? pack.hours : '', price: pack ? pack.price : '', stage: q.get('stage') || (pack ? 'offer' : 'first'), from: !!(c || pack) };
}
export function scriptsView(d, st) {
  return html`${head('Скрипты', html`${topRight()}<a class="btn small" href="#/script/new?type=${st.type}&stage=${st.stage}">Добавить текст</a>`, st.from ? '#/clients' : '')}
  <form data-form="talk" class="panel talk">${select('Вид съёмки', 'type', st.type, typesOf(d).map((t) => [t.id, t.name]))}${clientField(d, 'Клиент', 'client', st.clientId, { ph: 'Имя для текста' })}<div class="own two">${field('Часов', 'hours', st.hours, { type: 'number', mode: 'decimal', min: 0 })}${field(`Сумма, ${settingsOf(d).currency}`, 'price', st.price, { type: 'number', mode: 'decimal', min: 0 })}</div></form>
  <div id="talk-steps"></div>`;
}
export const needsSum = (stage) => ['offer', 'booking'].includes(stage);
export function talkSteps(d, { type, client, hours, price, stage }) {
  const c = alive(d.clients).find((x) => norm(x.name) === norm(client)), typed = c ? '' : client.trim(), own = num(price) > 0;
  const shoot = c && newest(d, c.id).filter((s) => s.typeId === type && !atLeast(s, 'done')).at(-1);
  const s = { typeId: type, clientId: c && c.id, payments: [], ...shoot, ...(num(hours) > 0 && { hours: num(hours) }), ...(own && { id: 'now', price: num(price), discount: '' }) };
  const fill = (text, pack) => { const known = c ? text : typed ? text.replace(/\{имя\}/gi, () => typed) : text.replace(/^\{имя\}, (.)/i, (m, x) => x.toUpperCase()); return fillScript(known, d, s, pack, (k) => `[${k}]`); };
  const card = (title, text, edit) => html`<article class="say"><b>${title}</b><p class="msg">${text}</p><footer><button class="btn" data-act="copy">Скопировать</button><a class="btn ghost" href="${edit}">Изменить</a></footer></article>`;
  const packs = alive(d.packages).filter((p) => p.typeId === type && p.text).sort((a, b) => num(a.price) - num(b.price));
  const says = (id) => { const list = scriptsFor(d, id, type).map((x) => card(x.title, fill(x.text), `#/script/${x.id}`)); return id !== 'offer' ? list : own || !packs.length ? list : [...packs.map((p) => card(p.name, fill(p.text, p), `#/offer/${p.id}`)), ...list]; };
  const steps = SCRIPT_STAGES.map(([id, name, tip]) => ({ id, name, tip, list: says(id) })).filter((x) => x.list.length).map((x, i) => ({ ...x, n: i + 1 }));
  if (!steps.length) return empty('Для этого вида текстов пока нет.');
  const at = Math.max(0, steps.findIndex((x) => x.id === stage)), now = steps[at], prev = steps[at - 1], next = steps[at + 1];
  const parts = [['До брони', steps.filter((x) => BEFORE.includes(x.id))], ['После брони', steps.filter((x) => !BEFORE.includes(x.id))]].filter((p) => p[1].length);
  const to = (x, text, cls) => html`<button type="button" class="btn ${cls}" data-act="talk-go" data-to="${x.id}">${text}</button>`;
  return html`<div class="talkway"><nav class="path" aria-label="Этапы">${parts.map(([name, list]) => html`<span>${name}</span>${list.map((x) => html`<button type="button" class="${x === now ? 'on' : ''}" data-act="talk-go" data-to="${x.id}" ${x === now ? 'aria-current="step"' : ''}>${x.n}. ${x.name}</button>`)}`)}</nav>
  <section class="step" id="step-${now.id}"><h2>${now.n}. ${now.name}</h2><p class="tip">${now.tip}</p>${now.list}
    <div class="walk">${prev ? to(prev, 'Назад', 'ghost') : ''}${next ? to(next, `Дальше: ${next.name}`, 'ghost') : ''}</div></section></div>`;
}
export function offerForm(d, id) {
  const p = byId(d.packages, id); if (!p) return html`${head('Текст пакета', '', '#/scripts')}${empty('Пакет не найден.')}`;
  return html`${head(p.name, '', '#/scripts')}<form data-form="offer" data-id="${id}" class="panel">${field('Текст предложения', 'text', p.text, { area: true, rows: 12 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>`;
}
export function scriptForm(d, id, q) {
  const s = byId(scriptsOf(d), id) || { typeId: q.get('type'), stage: q.get('stage') || 'first' };
  return html`${head(s.id ? 'Изменить текст' : 'Новый текст', '', '#/scripts')}<form data-form="script" data-id="${s.id || ''}" class="panel">${field('Название', 'title', s.title, { required: true })}${select('Этап', 'stage', s.stage, SCRIPT_STAGES.map(([v, n]) => [v, n]))}${select('Вид съёмки', 'typeId', s.typeId, typeOptions(d, 'Для всех'))}${field('Текст', 'text', s.text, { area: true, rows: 12 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>
  ${s.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="scripts" data-id="${s.id}" data-to="#/scripts">Удалить</button></p>` : ''}`;
}
