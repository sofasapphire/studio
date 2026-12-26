import { html, head, field, select, empty } from '../ui.js';
import { alive, typesOf, byId, settingsOf, fillScript, SCRIPT_STAGES } from '../logic.js';
import { topRight } from './today.js';
import { scriptBlock, typeColor } from './shoots.js';
const VARS = '{имя} {дата} {время} {место} {вид} {пакет} {состав} {часы} {цена} {предоплата} {остаток} {скидка} {ссылка} {хранение} {срок}';
const typeOptions = (d, all) => [['', all], ...typesOf(d).map((t) => [t.id, t.name])];
export function scriptsView(d, _, q) {
  const tab = q.get('t') || 'packs', type = q.get('type') || '', st = settingsOf(d);
  const seg = [['packs', 'Пакеты'], ['texts', 'Тексты']];
  const url = (t, ty) => `#/scripts?t=${t}&type=${ty}`;
  const fit = (x) => !type || !x.typeId || x.typeId === type;
  return html`${head('Скрипты', topRight())}<div class="seg">${seg.map(([k, n]) => html`<a href="${url(k, type)}" class="${k === tab ? 'on' : ''}">${n}</a>`)}</div>
  <div class="chips scroll">${typeOptions(d, 'Все').map(([v, n]) => html`<a class="chip ${v === type ? 'on' : ''}" href="${url(tab, v)}">${n}</a>`)}</div>
  ${tab === 'packs' ? html`<a class="btn ghost" href="#/calc">Калькулятор скидки</a><div class="list">${alive(d.packages).filter(fit).sort((a, b) => (a.order || 0) - (b.order || 0)).map((p) => html`<article class="card pack" style="--c:${typeColor(d, p.typeId)}"><b>${p.name}</b><span class="pct">${p.price ? `${p.price} ${st.currency}` : 'по запросу'}</span>
      <span class="sub">${[(byId(d.types, p.typeId) || {}).name, p.hours && p.hours + ' ч'].filter(Boolean).join(' · ')}</span><p class="msg">${p.includes}</p>
      <details><summary>Скрипт пакета</summary><p class="msg">${fillScript(p.text || '', d, null, p).replace(/___/g, '…')}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details>
      <div class="chips"><a class="chip" href="#/shoot/new?pack=${p.id}">Новая съёмка</a><a class="chip" href="#/package/${p.id}/edit">Изменить</a></div></article>`)}</div><a class="btn ghost" href="#/package/new?type=${type}">Добавить пакет</a>`
  : html`${SCRIPT_STAGES.map(([k, n]) => { const list = alive(d.scripts).filter((x) => x.stage === k && fit(x)); return list.length ? html`<h2>${n}</h2>${list.map((x) => html`<details class="card"><summary>${x.title}</summary>${scriptBlock('', x.text)}<a class="link" href="#/script/${x.id}/edit">Изменить</a></details>`)}` : ''; })}
    <a class="btn ghost" href="#/script/new?type=${type}">Добавить текст</a>`}
  ${!alive(d.scripts).length && !alive(d.packages).length ? empty('Готовые пакеты и тексты загрузятся при подключении к GitHub или из файла в настройках.') : ''}`;
}
const del = (x, col) => (x.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="${col}" data-id="${x.id}" data-to="#/scripts">Удалить</button></p>` : '');
export function packageForm(d, id, q) {
  const p = byId(d.packages, id) || { typeId: q.get('type') };
  return html`${head(p.id ? 'Изменить пакет' : 'Новый пакет', '', '#/scripts')}<form data-form="package" data-id="${p.id || ''}" class="panel">${field('Название', 'name', p.name, { required: true })}${select('Вид съёмки', 'typeId', p.typeId, typeOptions(d, 'Любой'))}
  <div class="two">${field('Цена', 'price', p.price, { type: 'number', mode: 'decimal', min: 0 })}${field('Часов', 'hours', p.hours, { type: 'number', mode: 'decimal', min: 0 })}</div>${field('Что входит', 'includes', p.includes, { area: true, rows: 4 })}${field('Скрипт пакета', 'text', p.text, { area: true, rows: 8 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>${del(p, 'packages')}`;
}
export function scriptForm(d, id, q) {
  const s = byId(d.scripts, id) || { typeId: q.get('type'), stage: 'other' };
  return html`${head(s.id ? 'Изменить текст' : 'Новый текст', '', '#/scripts?t=texts')}<form data-form="script" data-id="${s.id || ''}" class="panel">${field('Название', 'title', s.title, { required: true })}${select('Когда отправлять', 'stage', s.stage, SCRIPT_STAGES)}${select('Вид съёмки', 'typeId', s.typeId, typeOptions(d, 'Для всех'))}${field('Текст', 'text', s.text, { area: true, rows: 12 })}<p class="hint">Подставятся сами: ${VARS}</p><button class="btn">Сохранить</button></form>${del(s, 'scripts')}`;
}
