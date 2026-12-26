import { tabs, html, head, field, select, empty, icon } from '../../core/ui.js';
import { clientField, clientName } from '../../core/people.js';
import { KINDS, DURATIONS, kindOf, kindName, kindColor, alive, byId, columnsOf, cardsOf, columnOf, STAGES, todayISO, fmtDate, settingsOf, deadlineOf, atLeast } from '../../rules/index.js';
import { topRight } from '../today/view.js';
import { typeColor } from '../shoots/view.js';
const dur = (m) => (m < 60 ? `${m} мин` : `${String(m / 60).replace('.', ',')} ч`);
const mover = (id, act, now, options) => html`<select class="move" data-move="${act}" data-id="${id}" aria-label="Переместить">${options.map(([v, n]) => html`<option value="${v}" ${v === now ? 'selected' : ''}>${n}</option>`)}</select>`;
const column = (id, act, name, cards) => html`<section class="col" data-drop="${act}" data-col="${id}"><h2>${name}<small>${cards.length}</small></h2>${cards}</section>`;
const VIEWS = [['all', 'Все задачи', '#/board'], ['work', 'Рабочие', '#/board/work'], ['personal', 'Личные', '#/board/personal'], ['shoots', 'Съёмки в работе', '#/board/shoots']];
export function boardView(d, tab) {
  const now = VIEWS.some((x) => x[0] === tab) ? tab : 'all', shoots = now === 'shoots', today = todayISO();
  return html`${head('Задачи', html`${topRight()}${shoots ? '' : html`<a class="btn small" href="#/task/new${now === 'personal' ? '?kind=personal' : ''}">Добавить</a>`}`)}
  <div class="row boardbar">${tabs(VIEWS, now)}${shoots ? '' : html`<a class="link" href="#/columns">Настроить колонки</a>`}</div>
  <div class="board">${shoots ? shootColumns(d, today) : taskColumns(d, today, now)}</div>`;
}
function taskColumns(d, today, now) {
  const fit = (t) => now === 'all' || (kindOf(t) === 'personal') === (now === 'personal');
  const cols = columnsOf(d), options = cols.map((c) => [c.id, c.name]);
  return cols.map((c) => column(c.id, 'task', c.name, cardsOf(d, cols, c.id).filter(fit).slice(0, c.done ? 20 : 999).map((t) => html`<article class="card kind" draggable="true" data-card="${t.id}" style="--c:${kindColor(d, kindOf(t))}"><a href="#/task/${t.id}"><b>${t.title}</b></a>
    <p class="tagline">${kindName(kindOf(t))}${Number(t.mins) ? `, ${dur(t.mins)}` : ''}</p>${t.clientId ? html`<p class="sub">${clientName(d, t.clientId)}</p>` : ''}${t.date ? html`<p class="sub ${!t.done && t.date < today ? 'warn' : ''}">${fmtDate(t.date)}${t.time ? ', ' + t.time : ''}</p>` : ''}${mover(t.id, 'task', c.id, options)}</article>`)));
}
function shootColumns(d, today) {
  const st = settingsOf(d), options = STAGES.map((x) => [x.id, x.name]), open = alive(d.shoots).filter((s) => !s.cancelled && s.stage !== 'done').sort((a, b) => ((a.date || '9999') < (b.date || '9999') ? -1 : 1));
  return STAGES.filter((x) => x.id !== 'done').map((x) => column(x.id, 'stage', x.name, open.filter((s) => (s.stage || 'lead') === x.id).map((s) => {
    const due = atLeast(s, 'shot') && !atLeast(s, 'delivered') ? deadlineOf(s, st) : '';
    return html`<article class="card shoot" draggable="true" data-card="${s.id}" style="--c:${typeColor(d, s.typeId)}"><a href="#/shoot/${s.id}"><b>${clientName(d, s.clientId) || 'Без клиента'}</b></a><p class="sub">${s.date ? fmtDate(s.date) : 'Без даты'}</p>
      ${due ? html`<p class="sub ${due < today ? 'warn' : ''}">Отдать до ${fmtDate(due)}</p>` : ''}${mover(s.id, 'stage', x.id, options)}</article>`;
  })));
}
export function taskForm(d, id, q) {
  const t = byId(d.tasks, id) || { kind: q.get('kind') || (q.has('promise') ? 'promise' : 'work'), time: q.get('time') || '', shootId: q.get('shoot') || '', clientId: q.get('client') || (byId(d.shoots, q.get('shoot')) || {}).clientId, date: q.get('date') || '' }, cols = columnsOf(d);
  const shoots = alive(d.shoots).filter((s) => !s.cancelled && (s.stage !== 'done' || s.id === t.shootId)).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
  return html`${head(t.id ? 'Изменить дело' : 'Новое дело', '', '#/board')}${t.id ? '' : html`<div class="seg"><a class="on">Дело или встреча</a><a href="#/shoot/new?date=${t.date}&time=${t.time}">Съёмка</a></div>`}<form data-form="card" data-id="${t.id || ''}" class="panel">${field('Что сделать', 'title', t.title, { required: true })}
  ${select('Вид', 'kind', kindOf(t), KINDS.map(([k, n]) => [k, n]))}
  ${clientField(d, 'Клиент', 'client', t.clientId, { ph: 'Необязательно' })}${select('Съёмка', 'shootId', t.shootId, [['', 'Не связано'], ...shoots.map((s) => [s.id, `${clientName(d, s.clientId) || 'Без клиента'}${s.date ? ', ' + fmtDate(s.date) : ''}`])])}
  <div class="two">${field('Срок', 'date', t.date, { type: 'date' })}${field('Время', 'time', t.time, { type: 'time' })}</div>${select('Сколько займёт', 'mins', String(t.mins || ''), DURATIONS)}${select('Колонка', 'columnId', t.id ? columnOf(t, cols) : '', [...(t.id ? [] : [['', 'Сама подберётся']]), ...cols.map((c) => [c.id, c.name])])}
  ${field('Подробности', 'note', t.note, { area: true })}<button class="btn">Сохранить</button></form>
  ${t.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="tasks" data-id="${t.id}" data-to="#/board">Удалить</button></p>` : ''}`;
}
export function columnsView(d) {
  const cols = columnsOf(d);
  return html`${head('Колонки доски', '', '#/board')}<form data-form="columns" class="panel">${cols.map((c, i) => html`<div class="type"><input name="name:${c.id}" value="${c.name}" required aria-label="Название колонки">
    <button type="button" class="ib" data-act="column-move" data-id="${c.id}" data-by="-1" ${i ? '' : 'disabled'} aria-label="Левее">${icon('back')}</button><button type="button" class="ib" data-act="column-move" data-id="${c.id}" data-by="1" ${i < cols.length - 1 ? '' : 'disabled'} aria-label="Правее">${icon('next')}</button>
    ${c.done ? html`<span class="sub">для готовых</span>` : html`<button type="button" class="link danger" data-act="column-del" data-id="${c.id}">Удалить</button>`}</div>`)}
  <div class="type"><input name="newName" placeholder="Новая колонка" aria-label="Новая колонка"></div><button class="btn">Сохранить</button></form><p class="hint">Если удалить колонку, её карточки перейдут в другую и не пропадут.</p>`;
}
