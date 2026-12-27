import { tabs, html, head, field, select, empty, icon, HUES } from '../../core/ui.js';
import { clientField, clientName } from '../../core/people.js';
import { KINDS, DURATIONS, kindOf, kindName, kindColor, alive, byId, columnsOf, boardCards, columnOf, dueOf, dueColumns, duePill, norm, CONTENT_COLOR, STAGES, todayISO, fmtDate, plural, settingsOf, deadlineOf, atLeast, SHOOT_COLOR } from '../../rules/index.js';
import { chatBox, chatOpen } from '../../core/chat.js';
import { topRight } from '../today/view.js';
const dur = (m) => (m < 60 ? `${m} мин` : `${String(m / 60).replace('.', ',')} ч`);
const DONE = '#a6dc5a', DUE_HUE = { late: '#ff8a85', today: '#c3e06a', week: '#5cc8f2', next: '#7ddbe0', later: '#a9bdf7', none: '#c6c8d2', done: DONE };
const column = ({ id, act, name, hue, cards, add, edit }) => html`<section class="col" data-drop="${act}" data-col="${id}" style="--h:${hue}"><h2>${name}<span><small>${cards.length}</small>${edit ? html`<button type="button" data-act="col-edit" data-id="${id}" aria-label="Изменить стадию: ${name}" title="Изменить стадию">${icon('pencil')}</button>` : ''}</span></h2>${add ? html`<button type="button" class="quick-add" data-act="quick" data-col="${id}" data-by="${act}" aria-label="Быстрая задача: ${name}">+</button>` : ''}${cards}</section>`;
const VIEWS = [['list', 'Список'], ['board', 'Канбан'], ['due', 'Сроки']], KINDTABS = [['all', 'Все', ''], ['work', 'Рабочие', '/work'], ['content', 'Контент', '/content'], ['personal', 'Личные', '/personal'], ['shoots', 'Съёмки', '/shoots']];
// view — «list», «board» или «due», выбор помнит index.js.
export function boardView(d, tab, view, find) {
  const [now, , path] = KINDTABS.find((x) => x[0] === tab) || KINDTABS[0], shoots = now === 'shoots', content = now === 'content', today = todayISO(), cols = columnsOf(d);
  const cards = shoots ? [] : boardCards(d, cols, now, today), late = cards.filter((c) => dueOf(c, today) === 'late').length, add = !content;
  const body = shoots ? html`<div class="board">${shootColumns(d, today)}</div>` : view === 'list' ? taskList(d, cards, cols, today)
    : html`<div class="board">${view === 'due' ? dueColumns(today).map(([id, name]) => column({ id, act: 'due', name, hue: DUE_HUE[id], add: add && !['late', 'done'].includes(id), cards: last(cards.filter((c) => dueOf(c, today) === id), id === 'done').map((c) => taskTile(d, c, today)) }))
      : cols.filter((c) => !content || c.id !== 'c-promise' || cards.some((x) => x.col === c.id)).map((c, i) => column({ id: c.id, act: 'task', name: c.name, hue: c.done ? DONE : HUES[i % HUES.length], add: add && !c.done, edit: true, cards: last(cards.filter((t) => t.col === c.id), c.done).map((t) => taskTile(d, t, today)) }))}${view === 'board' ? html`<section class="col newcol"><button type="button" class="btn small ghost" data-act="col-new">+ Новая стадия</button></section>` : ''}</div>`;
  return html`${head('Задачи', html`${topRight()}${shoots ? '' : html`<a class="btn small" href="${content ? '#/post/new' : `#/task/new${now === 'personal' ? '?kind=personal' : ''}`}">Создать</a><a class="ib setup" href="#/columns" aria-label="Настроить стадии" title="Настроить стадии">${icon('gear')}</a>`}`)}
  <div class="tbar">${shoots ? '' : tabs(VIEWS.map(([k, n]) => [k, n, `#/board${path}?v=${k}`]), view)}<input type="search" data-find value="${find}" placeholder="Поиск по задачам" aria-label="Поиск по задачам">${!shoots && view !== 'due' ? html`${view === 'board' ? html`<button type="button" class="btn small ghost" data-act="col-new">+ Стадия</button>` : ''}` : ''}${late ? html`<a class="late" href="#/board${path}?v=due">Просрочены <b>${late}</b></a>` : ''}</div>
  <div class="chips scroll tkinds">${KINDTABS.map(([k, n, p]) => html`<a class="chip ${k === now ? 'on' : ''}" href="#/board${p}">${n}</a>`)}</div>
  ${cards.some((c) => c.kind === 'content') && !content ? html`<p class="hint">Контент здесь на две недели вперёд. <a class="link" href="#/board/content">Весь план</a></p>` : ''}${body}`;
}
const last = (list, done) => (done ? list.slice(-20).reverse() : list);
const color = (d, k) => (k === 'content' ? CONTENT_COLOR : kindColor(d, k)), label = (k) => (k === 'content' ? 'Контент' : kindName(k));
export const pill = (t, today) => { const [text, cls] = duePill(t, today); return html`<span class="dpill ${cls}">${text}</span>`; };
const extras = (t) => html`${t.checks && t.checks.length ? html`<span>${icon('check')}${t.checks.filter((x) => x.done).length}/${t.checks.length}</span>` : ''}${t.talk ? html`<span>${icon('chat')}${t.talk}</span>` : ''}${t.mins ? html`<span>${dur(t.mins)}</span>` : ''}`;
const fire = (t) => (t.hot ? html`<span class="hot" title="Важно">${icon('fire')}</span>` : '');
// На телефоне перетаскивать неудобно: следующая стадия одной кнопкой рядом со сроком. Остальные стадии — внутри карточки.
const nextStage = (d, t) => { if (t.done) return ''; const cols = columnsOf(d), rest = cols.slice(cols.findIndex((c) => c.id === t.col) + 1), to = rest.find((c) => !c.done && !(t.col === 'c-promise' && c.id === 'c-todo')) || cols.find((c) => c.done); return to ? html`<button type="button" class="tonext phone-only" data-act="tile-next" data-id="${t.id}" data-to="${to.id}">${to.id === 'c-doing' && to.name === 'В работе' ? 'В работу' : to.name}</button>` : ''; };
const taskTile = (d, t, today) => html`<article class="card kind ${t.done ? 'is-done' : ''}" draggable="true" data-card="${t.id}" data-text="${norm(`${t.title} ${t.about || ''} ${clientName(d, t.clientId) || ''}`)}" style="--c:${color(d, t.kind)}"><a class="whole" href="${t.href}"><b>${t.title}</b>${fire(t)}</a>
  ${t.about ? html`<p class="sub">${t.about}</p>` : ''}${t.clientId ? html`<p class="sub">${clientName(d, t.clientId)}</p>` : ''}${t.kind === 'work' ? '' : html`<p class="tags"><i>${label(t.kind)}</i></p>`}<p class="tfoot">${pill(t, today)}${extras(t)}${nextStage(d, t)}</p>${chatOpen(t.id)}</article>`;
function taskList(d, cards, cols, today) {
  if (!cards.length) return empty('Здесь пока пусто.');
  const rows = [...cards.filter((c) => !c.done), ...last(cards.filter((c) => c.done), true).slice(0, 10)];
  return html`<div class="tlist" role="table"><div class="trow thead" role="row"><span></span><span>Название</span><span>Крайний срок</span><span>Клиент</span><span>Вид</span><span>Стадия</span></div>${rows.map((t) => html`<div class="trow ${t.done ? 'is-done' : ''}" role="row" data-text="${norm(`${t.title} ${t.about || ''} ${clientName(d, t.clientId) || ''}`)}">
    <button class="check" data-act="card-done" data-id="${t.id}" aria-pressed="${t.done}" aria-label="${t.done ? 'Вернуть в работу' : 'Завершить'}: ${t.title}"></button>
    <span class="tname"><a class="whole" href="${t.href}"><b>${t.title}</b>${fire(t)}</a>${t.about ? html`<small>${t.about}</small>` : ''}<span class="tfoot">${extras(t)}</span>${chatOpen(t.id)}</span>
    <span>${pill(t, today)}</span><span class="tcl">${clientName(d, t.clientId) || ''}</span><span class="tk"><i style="background:${color(d, t.kind)}"></i>${label(t.kind)}</span><span class="tst">${(byId(cols, t.col) || {}).name}</span></div>`)}</div>`;
}
function shootColumns(d, today) {
  const st = settingsOf(d), open = alive(d.shoots).filter((s) => !s.cancelled && s.stage !== 'done').sort((a, b) => ((a.date || '9999') < (b.date || '9999') ? -1 : 1));
  return STAGES.filter((x) => x.id !== 'done').map((x, i) => column({ id: x.id, act: 'stage', name: x.name, hue: HUES[i % HUES.length], cards: open.filter((s) => (s.stage || 'lead') === x.id).map((s) => {
    const due = atLeast(s, 'shot') && !atLeast(s, 'delivered') ? deadlineOf(s, st) : '', name = clientName(d, s.clientId) || 'Без клиента';
    return html`<article class="card kind" draggable="true" data-card="${s.id}" data-text="${norm(name)}" style="--c:${SHOOT_COLOR}"><a class="whole" href="#/shoot/${s.id}"><b>${name}</b></a><p class="sub">Съёмка: ${s.date ? fmtDate(s.date) : 'без даты'}</p>
      ${due ? html`<p class="tfoot">Отдать ${pill({ date: due }, today)}</p>` : ''}${(s.comments || []).length ? html`<p class="tfoot">${extras({ talk: s.comments.length })}</p>` : ''}${chatOpen(`shoot:${s.id}`)}</article>`;
  }) }));
}
const shootOptions = (d, id) => [['', 'Не связано'], ...alive(d.shoots).filter((s) => s.id === id || (!s.cancelled && s.stage !== 'done')).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1)).map((s) => [s.id, `${clientName(d, s.clientId) || 'Без клиента'}${s.date ? ', ' + fmtDate(s.date) : ''}`])];
// Правка стадии прямо на доске: открывается под заголовком колонки.
export function columnEdit(d, id) {
  const cols = columnsOf(d), i = cols.findIndex((c) => c.id === id), c = cols[i];
  const step = (by, name, text, off) => html`<button type="button" class="btn small ghost" data-act="column-move" data-id="${id}" data-by="${by}" ${off ? 'disabled' : ''} aria-label="${name}">${text}</button>`;
  return html`<form data-form="col-edit" data-id="${id}" class="quick-form"><input name="name" value="${c.name}" required aria-label="Название стадии" autocomplete="off"><button class="btn small">Сохранить</button><div class="colmove">${step(-1, 'Передвинуть левее', '←', !i)}${step(1, 'Передвинуть правее', '→', i === cols.length - 1)}</div>${c.done ? html`<span class="sub">Сюда попадают готовые задачи</span>` : html`<button type="button" class="link danger" data-act="column-del" data-id="${id}">Удалить стадию</button>`}</form>`;
}
export const columnNew = () => html`<form data-form="col-new" class="quick-form"><input name="name" required placeholder="Название стадии" aria-label="Название новой стадии" autocomplete="off"><button class="btn small">Добавить</button></form>`;
// Карточка задачи: всё правится на месте и сохраняется само. Слева описание, поля и чек-лист, справа комментарии.
export function taskCard(d, id) {
  const t = byId(d.tasks, id); if (!t) return html`${head('Задача', '', '#/board')}${empty('Задача не найдена.')}`;
  const cols = columnsOf(d), col = columnOf(t, cols), today = todayISO(), checks = t.checks || [], ready = checks.filter((x) => x.done).length, doing = cols.find((c) => c.id === 'c-doing');
  const line = (name, body) => html`<div class="crow"><span>${name}</span><div>${body}</div></div>`, sel = (name, value, options, long) => html`<select name="${name}" ${long ? 'data-long' : ''}>${options.map(([v, n]) => html`<option value="${v}" ${v === (value || '') ? 'selected' : ''}>${n}</option>`)}</select>`;
  return html`${head('Задача', html`<button type="button" class="ib hotbtn ${t.hot ? 'on' : ''}" data-act="task-hot" data-id="${id}" aria-pressed="${!!t.hot}" aria-label="Важная задача" title="Важная задача">${icon('fire')}</button><button type="button" class="ib" data-act="del" data-col="tasks" data-id="${id}" data-to="#/board" aria-label="Удалить задачу" title="Удалить задачу">${icon('trash')}</button>`, '#/board')}
  <div class="tcard"><div class="tmain">
    <form data-form="task-quick" data-id="${id}"><section class="panel"><textarea class="ttitle" name="title" rows="1" aria-label="Название">${t.title}</textarea><textarea class="tnote" name="note" rows="3" aria-label="Описание" placeholder="Добавить описание">${t.note || ''}</textarea></section>
    <section class="panel">${line('Стадия', sel('columnId', col, cols.map((c) => [c.id, c.name])))}${line('Крайний срок', html`<div class="tdue"><input type="date" name="date" value="${t.date || ''}" aria-label="Крайний срок"><input type="time" name="time" value="${t.time || ''}" aria-label="Время"></div><span data-pill>${pill(t, today)}</span>`)}
      ${line('Вид', sel('kind', kindOf(t), KINDS.map(([k, n]) => [k, n])))}${line('Клиент', html`<input name="client" value="${clientName(d, t.clientId) || ''}" data-people autocomplete="off" placeholder="Не указан" aria-label="Клиент">${t.clientId ? html`<a class="link" href="#/client/${t.clientId}">Открыть карточку</a>` : ''}`)}
      ${line('Съёмка', html`${sel('shootId', t.shootId, shootOptions(d, t.shootId), true)}${byId(d.shoots, t.shootId) ? html`<a class="link" href="#/shoot/${t.shootId}">Открыть съёмку</a>` : ''}`)}${line('Займёт', sel('mins', String(t.mins || ''), DURATIONS))}<p class="sub saved" data-saved role="status"></p></section></form>
    <section class="panel"><div class="row"><h2>Чек-лист</h2>${checks.length ? html`<span class="sub">${ready} из ${checks.length}</span>` : ''}</div>${checks.length ? html`<span class="bar"><i style="width:${Math.round((ready / checks.length) * 100)}%"></i></span>` : ''}
      ${checks.map((x) => html`<div class="citem ${x.done ? 'is-done' : ''}"><label class="tick"><input type="checkbox" data-check="${x.id}" data-id="${id}" ${x.done ? 'checked' : ''}><b>${x.text}</b></label><button type="button" class="ib" data-act="check-del" data-id="${id}" data-check-id="${x.id}" aria-label="Удалить пункт: ${x.text}">×</button></div>`)}
      <form data-form="check-add" data-id="${id}" class="inline"><input name="text" required placeholder="Добавить пункт" aria-label="Добавить пункт" autocomplete="off"><button class="btn small ghost">Добавить</button></form></section>
    <div class="tactions">${t.done ? html`<button class="btn" data-act="task-stage" data-id="${id}" data-to="open">Возобновить</button>` : html`${doing && col !== doing.id ? html`<button class="btn" data-act="task-stage" data-id="${id}" data-to="${doing.id}">Начать</button>` : ''}<button class="btn ${doing && col !== doing.id ? 'ghost' : ''}" data-act="task-stage" data-id="${id}" data-to="done">Завершить</button>`}</div></div>
  ${chatBox(id, t.comments)}</div>`;
}
export function taskForm(d, q) {
  const t = { kind: q.get('kind') || (q.has('promise') ? 'promise' : 'work'), time: q.get('time') || '', shootId: q.get('shoot') || '', clientId: q.get('client') || (byId(d.shoots, q.get('shoot')) || {}).clientId, date: q.get('date') || '' }, cols = columnsOf(d);
  return html`${head('Новая задача', '', '#/board')}<div class="seg"><a class="on">Дело или встреча</a><a href="#/shoot/new?date=${t.date}&time=${t.time}">Съёмка</a></div><form data-form="card" class="panel">${field('Название задачи', 'title', '', { required: true })}${field('Описание', 'note', '', { area: true, ph: 'Необязательно' })}
  ${select('Вид', 'kind', kindOf(t), KINDS.map(([k, n]) => [k, n]))}
  ${clientField(d, 'Клиент', 'client', t.clientId, { ph: 'Необязательно' })}${select('Съёмка', 'shootId', t.shootId, shootOptions(d, t.shootId), true)}
  <div class="two">${field('Крайний срок', 'date', t.date, { type: 'date' })}${field('Время', 'time', t.time, { type: 'time' })}</div>${select('Сколько займёт', 'mins', String(t.mins || ''), DURATIONS)}${select('Стадия', 'columnId', '', [['', 'Сама подберётся'], ...cols.map((c) => [c.id, c.name])])}
  <button class="btn">Создать</button></form>`;
}
// Страница стадий: порядок меняется за точки слева, название сохраняется само.
export function columnsView(d) {
  const cols = columnsOf(d), cards = boardCards(d, cols, 'all', todayISO());
  const row = (c, i) => { const n = cards.filter((x) => x.col === c.id).length; return html`<li class="stage" data-stage="${c.id}" style="--h:${c.done ? DONE : HUES[i % HUES.length]}"><button type="button" class="grip" data-grip aria-label="Передвинуть стадию «${c.name}»: потяни или нажми стрелку вверх или вниз"><i></i></button>
    <input data-stage-name="${c.id}" value="${c.name}" aria-label="Название стадии" autocomplete="off" enterkeyhint="done"><small>${c.done ? 'готовые' : n ? `${n} ${plural(n, 'задача', 'задачи', 'задач')}` : 'пусто'}</small>
    ${c.done ? html`<span class="ib"></span>` : html`<button type="button" class="ib" data-act="column-del" data-id="${c.id}" aria-label="Удалить стадию «${c.name}»" title="Удалить">${icon('trash')}</button>`}</li>`; };
  return html`${head('Стадии задач', '', '#/board')}<div class="stagebox"><p class="hint">Порядок меняется за точки слева, название — нажатием. Всё сохраняется само.</p><ol class="stages">${cols.map(row)}</ol>
  <form data-form="col-new" class="stageadd"><input name="name" required placeholder="Новая стадия" aria-label="Название новой стадии" autocomplete="off"><button class="btn small">Добавить</button></form></div>`;
}
