import { html, head, field, select, empty } from '../../core/ui.js';
import { clientField } from '../../core/people.js';
import { alive, typesOf, byId, fillScript, norm, SCRIPT_STAGES } from '../../rules/index.js';
import { topRight } from '../today/view.js';
import { scriptBlock } from '../shoots/view.js';
const VARS = '{имя} {дата} {время} {место} {вид} {пакет} {состав} {часы} {цена} {предоплата} {остаток} {скидка} {ссылка} {хранение} {срок}';
const typeOptions = (d, all) => [['', all], ...typesOf(d).map((t) => [t.id, t.name])];
const OFFER = 'offer';
export function scriptsView(d, _, q) {
  const type = q.get('type') || '', pack = byId(d.packages, q.get('pack')), fit = (x) => !type || !x.typeId || x.typeId === type;
  const offers = alive(d.packages).filter((p) => p.text && fit(p));
  return html`${head('Скрипты', html`${topRight()}<a class="btn small" href="#/script/new?type=${type}">Добавить текст</a>`)}
  <form data-form="compose" class="panel"><h2>Собрать сообщение</h2>
    <div class="cols">${select('Пакет', 'pack', pack ? pack.id : '', [['', 'Без пакета'], ...alive(d.packages).map((p) => [p.id, p.name])])}${select('Повод', 'stage', OFFER, [[OFFER, 'Предложить пакет'], ...SCRIPT_STAGES])}${clientField(d, 'Клиент', 'client', '', { ph: 'Необязательно' })}</div>
    <div id="compose-out"></div></form>
  <div class="chips scroll">${typeOptions(d, 'Все').map(([v, n]) => html`<a class="chip ${v === type ? 'on' : ''}" href="#/scripts?type=${v}">${n}</a>`)}</div>
  ${offers.length ? html`<h2>Предложить пакет</h2>${offers.map((p) => html`<details class="card"><summary>${p.name}</summary>${scriptBlock('', p.text)}<a class="link" href="#/offer/${p.id}">Изменить</a></details>`)}` : ''}
  ${SCRIPT_STAGES.map(([k, n]) => { const list = alive(d.scripts).filter((x) => x.stage === k && fit(x)); return list.length ? html`<h2>${n}</h2>${list.map((x) => html`<details class="card"><summary>${x.title}</summary>${scriptBlock('', x.text)}<a class="link" href="#/script/${x.id}">Изменить</a></details>`)}` : ''; })}
  ${!alive(d.scripts).length && !offers.length ? empty('Готовых текстов пока нет.') : ''}`;
}
export function composeUpdate(f, d) {
  const p = byId(d.packages, f.pack.value), c = alive(d.clients).find((x) => norm(x.name) === norm(f.client.value)), stage = f.stage.value, type = p ? p.typeId : '';
  const texts = stage === OFFER ? (p && p.text ? [{ title: p.name, text: p.text }] : []) : alive(d.scripts).filter((x) => x.stage === stage && (!x.typeId || !type || x.typeId === type));
  const name = c ? '' : f.client.value.trim();
  const fill = (t) => fillScript(name ? t.replace(/\{имя\}/gi, name) : t, d, { clientId: c && c.id, typeId: type }, p).replace(/___/g, '…');
  f.querySelector('#compose-out').innerHTML = texts.length ? html`${texts.map((x) => scriptBlock(x.title, fill(x.text)))}`
    : html`<p class="hint">${stage === OFFER ? (p ? html`У пакета ещё нет текста. <a class="link" href="#/offer/${p.id}">Написать</a>` : 'Выбери пакет из прайс-листа.') : 'Для этого повода текстов нет.'}</p>`;
}
export function offerForm(d, id) {
  const p = byId(d.packages, id); if (!p) return html`${head('Текст пакета', '', '#/scripts')}${empty('Пакет не найден.')}`;
  return html`${head(p.name, '', '#/scripts')}<form data-form="offer" data-id="${id}" class="panel">${field('Текст предложения', 'text', p.text, { area: true, rows: 12 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>`;
}
export function scriptForm(d, id, q) {
  const s = byId(d.scripts, id) || { typeId: q.get('type'), stage: 'other' };
  return html`${head(s.id ? 'Изменить текст' : 'Новый текст', '', '#/scripts')}<form data-form="script" data-id="${s.id || ''}" class="panel">${field('Название', 'title', s.title, { required: true })}${select('Когда отправлять', 'stage', s.stage, SCRIPT_STAGES)}${select('Вид съёмки', 'typeId', s.typeId, typeOptions(d, 'Для всех'))}${field('Текст', 'text', s.text, { area: true, rows: 12 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>
  ${s.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="scripts" data-id="${s.id}" data-to="#/scripts">Удалить</button></p>` : ''}`;
}
