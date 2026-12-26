import { html, head, field, select, empty } from '../../core/ui.js';
import { clientField } from '../../core/people.js';
import { alive, typesOf, byId, atLeast, fillScript, norm, num, scriptsOf, scriptsFor, settingsOf, SCRIPT_STAGES, BEFORE } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const VARS = '{имя} {дата} {время} {место} {вид} {пакет} {состав} {часы} {цена} {предоплата} {остаток} {скидка} {ссылка} {хранение} {срок}';
const typeOptions = (d, all) => [['', all], ...typesOf(d).map((t) => [t.id, t.name])];
const newest = (d, clientId) => alive(d.shoots).filter((s) => s.clientId === clientId && !s.cancelled).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1));
// Вид съёмки открыт — видны все этапы подряд, от приветствия до брони и дальше.
export function scriptsView(d, _, q) {
  const types = typesOf(d), c = byId(d.clients, q.get('client')), pack = byId(d.packages, q.get('pack')), last = c && newest(d, c.id)[0];
  const type = (byId(types, q.get('type')) || byId(types, pack && pack.typeId) || byId(types, last && last.typeId) || types[0] || { id: '' }).id, extra = c ? `&client=${c.id}` : '';
  return html`${head('Скрипты', html`${topRight()}<a class="btn small" href="#/script/new?type=${type}">Добавить текст</a>`)}
  <div class="chips types">${types.map((t) => html`<a class="chip ${t.id === type ? 'on' : ''}" href="#/scripts?type=${t.id}${extra}">${t.name}</a>`)}</div>
  <form data-form="talk" data-type="${type}" class="panel talk">${clientField(d, 'Клиент', 'client', c ? c.id : '', { ph: 'Имя подставится в тексты' })}${field('Часов', 'hours', pack ? pack.hours : '', { type: 'number', mode: 'decimal', min: 0 })}${field(`Сумма, ${settingsOf(d).currency}`, 'price', pack ? pack.price : '', { type: 'number', mode: 'decimal', min: 0 })}</form>
  <div id="talk-steps"></div>`;
}
export function talkSteps(d, { type, client, hours, price }) {
  const c = alive(d.clients).find((x) => norm(x.name) === norm(client)), typed = c ? '' : client.trim(), own = num(price) > 0;
  const shoot = c && newest(d, c.id).filter((s) => s.typeId === type && !atLeast(s, 'done')).at(-1);
  const s = { typeId: type, clientId: c && c.id, payments: [], ...shoot, ...(num(hours) > 0 && { hours: num(hours) }), ...(own && { id: 'now', price: num(price), discount: '' }) };
  const fill = (text, pack) => { const known = c ? text : typed ? text.replace(/\{имя\}/gi, () => typed) : text.replace(/^\{имя\}, (.)/i, (m, x) => x.toUpperCase()); return fillScript(known, d, s, pack, (k) => `[${k}]`); };
  const card = (title, text, edit) => html`<article class="say"><header><b>${title}</b><button class="btn small" data-act="copy">Скопировать</button></header><p class="msg">${text}</p><a class="link" href="${edit}">Изменить</a></article>`;
  const packs = alive(d.packages).filter((p) => p.typeId === type && p.text).sort((a, b) => num(a.price) - num(b.price));
  const says = (stage) => { const list = scriptsFor(d, stage, type).map((x) => card(x.title, fill(x.text), `#/script/${x.id}`)); return stage !== 'offer' ? list : own || !packs.length ? list : [...packs.map((p) => card(p.name, fill(p.text, p), `#/offer/${p.id}`)), ...list]; };
  const steps = SCRIPT_STAGES.map(([id, name, tip]) => ({ id, name, tip, list: says(id) })).filter((x) => x.list.length).map((x, i) => ({ ...x, n: i + 1 }));
  const parts = [['До брони', steps.filter((x) => BEFORE.includes(x.id))], ['После брони', steps.filter((x) => !BEFORE.includes(x.id))]].filter((p) => p[1].length);
  if (!steps.length) return empty('Для этого вида текстов пока нет.');
  return html`<div class="talkway"><nav class="path" aria-label="Этапы">${parts.map(([name, list]) => html`<span>${name}</span>${list.map((x) => html`<button type="button" data-act="talk-go" data-to="${x.id}">${x.n}. ${x.name}</button>`)}`)}</nav>
  <div>${parts.map(([name, list]) => html`<h2>${name}</h2>${list.map((x) => html`<section class="step" id="step-${x.id}"><h3>${x.n}. ${x.name}</h3><p class="tip">${x.tip}</p>${x.list}</section>`)}`)}</div></div>`;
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
