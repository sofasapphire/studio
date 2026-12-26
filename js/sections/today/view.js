import { html, head, icon, empty, select, themeButton } from '../../core/ui.js';
import { dupCount, reminders, todayISO, fmtDate, atLeast, stageOf, summary, incomeOf, KINDS, DURATIONS, kindOf, kindName, kindColor, alive, byId, moneyOf, settingsOf, scriptsFor, fillScript, STAGES, SHOOT_COLOR, contentItems } from '../../rules/index.js';
import { todo as contentTodo } from '../content/view.js';
import { hasRecovery } from '../../core/store.js';
import { camera } from './camera.js';

export const topRight = () => html`<span class="phone"><span data-sync></span><a class="ib" href="#/search" aria-label="Поиск">${icon('search')}</a></span>`;
const cash = (v) => Math.round(v).toLocaleString('ru-RU');
export function todayView(d) {
  const today = todayISO(), st = settingsOf(d), cur = st.currency, list = reminders(d, today).filter((r) => !['task', 'content'].includes(r.kind)), month = today.slice(0, 7), live = alive(d.shoots).filter((s) => !s.cancelled);
  const soon = live.filter((s) => s.date >= today && !atLeast(s, 'shot')).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1)), tasks = alive(d.tasks).filter((t) => !t.done && (!t.date || t.date <= today)).sort((a, b) => ((a.date || '9') + (a.time || '99') < (b.date || '9') + (b.time || '99') ? -1 : 1));
  const income = summary(incomeOf(d, today).filter((x) => x.date.startsWith(month))).sum, plan = soon.filter((s) => s.date.startsWith(month)), ahead = plan.filter((s) => s.date > today).reduce((a, s) => a + moneyOf(s).net, 0), goal = Number(st.monthGoal) || 0, pct = goal ? Math.round((income / goal) * 100) : 0;
  const content = contentItems(d).filter((x) => !x.done && x.date <= today);
  const give = live.filter((s) => atLeast(s, 'shot') && !atLeast(s, 'delivered')).length, wait = live.filter((s) => s.stage !== 'lead').reduce((a, s) => a + moneyOf(s).left, 0);
  return html`${head('Сегодня', html`<span class="phone">${themeButton()}</span>${topRight()}`)}<p class="date">${fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  ${hasRecovery() ? '' : html`<a class="card remind l2" href="#/settings/safety"><b>Создай код восстановления</b><p>Он вернёт доступ, если забудешь пароль.</p></a>`}
  ${dupCount(d) ? html`<a class="card remind l2" href="#/dups"><b>Нашлись повторы: ${dupCount(d)}</b><p>Посмотри и объедини одинаковые съёмки и клиентов.</p></a>` : ''}
  <div class="home">
    <a class="widget camera" href="${goal ? '#/finance' : '#/settings/rules'}"><span class="row"><b>План месяца</b><em>${fmtDate(today, { month: 'long' })}</em></span>${camera()}<span class="row end"><span><strong>${cash(income)} ${cur}</strong><small>${goal ? `из ${cash(goal)} ${cur}` : 'Поставить цель на месяц'}${ahead ? `, впереди ещё ${cash(ahead)}` : ''}</small></span>${goal ? html`<mark>${pct}%</mark>` : ''}</span><i class="bar"><i style="width:${Math.min(100, pct)}%"></i></i></a>
    <section class="widget"><div class="row"><h2>Ближайшие съёмки</h2><a class="link" href="#/shoots">Все съёмки</a></div>
      ${soon.length ? soon.slice(0, 5).map((s) => html`<a class="line" href="#/shoot/${s.id}" style="--c:${SHOOT_COLOR}"><time>${fmtDate(s.date, { day: 'numeric', month: 'short' })}<small>${s.time || ''}</small></time><span><b>${(byId(d.clients, s.clientId) || {}).name || 'Без клиента'}</b><small>${[(byId(d.types, s.typeId) || {}).name, s.place].filter(Boolean).join(' · ')}</small></span><em>${stageOf(s).name}</em></a>`) : empty('Съёмок впереди пока нет.', html`<a class="btn small" href="#/shoot/new">Новая съёмка</a>`)}</section>
    <section class="widget"><div class="row"><h2>Задачи на сегодня</h2><a class="link" href="#/board">Все задачи</a></div>
      <div class="todos">${content.slice(0, 5).map((x) => contentTodo(x, today))}${tasks.slice(0, 8).map((t) => html`<div class="todo" style="--c:${kindColor(d, kindOf(t))}"><button class="check" data-act="task-done" data-id="${t.id}" aria-label="Готово: ${t.title}"></button><a href="#/task/${t.id}"><b>${t.title}</b><small>${[(byId(d.clients, t.clientId) || {}).name || kindName(kindOf(t)), t.date && t.date < today ? `с ${fmtDate(t.date)}` : ''].filter(Boolean).join(' · ')}</small></a><time>${t.time || ''}</time></div>`)}</div>
      ${tasks.length || content.length ? '' : html`<p class="sub">Дел на сегодня нет.</p>`}<details class="add"><summary>Добавить дело или встречу</summary>${taskForm(today)}</details></section>
    <section class="widget"><h2>Напоминания</h2>${list.length ? html`<div class="list">${list.slice(0, 6).map((r) => remind(d, r))}</div>${list.length > 6 ? html`<details><summary>Ещё ${list.length - 6}</summary><div class="list">${list.slice(6).map((r) => remind(d, r))}</div></details>` : ''}` : html`<p class="sub">На сегодня всё сделано.</p>`}</section>
    <section class="widget totals"><a href="#/shoots"><b>${plan.length}</b><small>осталось отснять в этом месяце</small></a><a href="#/board/shoots"><b>${give}</b><small>нужно отдать фото</small></a><a href="#/finance"><b>${cash(wait)}</b><small>ещё доплатят, ${cur}</small></a></section>
  </div>`;
}
export const taskForm = (date) => html`<form data-form="task"><label class="field"><span>Что сделать</span><input name="title" required></label><div class="two">${select('Вид', 'kind', 'work', KINDS.map(([k, n]) => [k, n]))}${select('Сколько займёт', 'mins', '', DURATIONS)}</div>
  <div class="two"><label class="field"><span>Дата</span><input type="date" name="date" value="${date}" required></label><label class="field"><span>Время</span><input type="time" name="time"></label></div><button class="btn small">Добавить</button></form>`;
function remind(d, r) {
  const s = r.shootId && byId(d.shoots, r.shootId), texts = r.script && s ? scriptsFor(d, r.script, s.typeId) : [], sc = texts.find((x) => x.id === r.scriptId) || texts[0];
  const to = r.taskId ? `#/task/${r.taskId}` : r.certId ? `#/cert/${r.certId}` : r.kind === 'write' ? '#/write' : r.kind === 'promo' && r.promoId ? '#/promos' : r.shootId ? `#/shoot/${r.shootId}` : r.clientId ? `#/client/${r.clientId}` : '';
  return html`<div class="card remind l${r.level}">${to ? html`<a href="${to}"><b>${r.name}</b></a>` : html`<b>${r.name}</b>`}<p>${r.title}</p>
    ${sc ? html`<details><summary>Текст сообщения</summary><p class="msg">${fillScript(sc.text, d, s)}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details>` : ''}
    ${r.text ? html`<details><summary>Текст сообщения</summary><p class="msg">${r.text}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details>` : ''}
    <div class="chips">${r.certField ? html`<button class="chip" data-act="cert-mark" data-id="${r.certId}" data-field="${r.certField}">Сообщение отправлено</button>` : ''}${r.done ? html`<button class="chip" data-act="mark" data-id="${r.shootId}" data-field="${r.done}">Сообщение отправлено</button>` : ''}
    ${r.stage ? html`<button class="chip" data-act="stage" data-id="${r.shootId}" data-stage="${r.stage}">${STAGES.find((x) => x.id === r.stage).name}</button>` : ''}
    ${r.kind === 'org' ? html`<button class="chip" data-act="org-wrote" data-id="${r.clientId}">Сообщение отправлено</button>` : ''}</div></div>`;
}
