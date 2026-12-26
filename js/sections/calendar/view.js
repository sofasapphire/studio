import { html, head, icon, empty } from '../../core/ui.js';
import { alive, todayISO, fmtDate, atLeast } from '../../rules/index.js';
import { shootCard, typeColor } from '../shoots/view.js';
import { topRight, taskForm } from '../today/view.js';
const pad = (n) => String(n).padStart(2, '0');
const shift = (ym, n) => { const [y, m] = ym.split('-').map(Number), k = y * 12 + m - 1 + n; return `${Math.floor(k / 12)}-${pad((k % 12) + 1)}`; };
export function calendarView(d, _, q) {
  const today = todayISO(), day = q.get('d') || '', ym = day.slice(0, 7) || q.get('m') || today.slice(0, 7), [y, m] = ym.split('-').map(Number);
  const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const shoots = alive(d.shoots).filter((s) => !s.cancelled && (s.date || '').startsWith(ym)).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1));
  const tasks = alive(d.tasks).filter((t) => (t.date || '').startsWith(ym)), done = shoots.filter((s) => atLeast(s, 'shot')).length;
  const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(' г.', '');
  const show = shoots.filter((s) => !day || s.date === day), showT = tasks.filter((t) => (day ? t.date === day : !t.done));
  return html`${head('Календарь', topRight())}
  <div class="stats"><div><b>${shoots.length - done}</b><span>осталось отснять</span></div><div><b>${done}</b><span>снято</span></div><div><b>${shoots.length}</b><span>съёмок в месяце</span></div></div>
  <div class="cal"><div class="row"><a class="ib" href="#/calendar?m=${shift(ym, -1)}" aria-label="Прошлый месяц">${icon('back')}</a><h2>${title}</h2><a class="ib" href="#/calendar?m=${shift(ym, 1)}" aria-label="Следующий месяц">${icon('next')}</a></div>
  <div class="grid">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((x) => html`<span class="wd">${x}</span>`)}${Array.from({ length: first }, () => html`<span></span>`)}
  ${Array.from({ length: count }, (_, i) => { const iso = `${ym}-${pad(i + 1)}`, on = shoots.filter((s) => s.date === iso);
    return html`<a href="#/calendar?${day === iso ? 'm=' + ym : 'd=' + iso}" class="day ${iso === today ? 'now' : ''} ${iso === day ? 'sel' : ''} ${on.length ? 'has' : ''}" aria-label="${fmtDate(iso)}, съёмок: ${on.length}">${i + 1}<i>${on.slice(0, 3).map((s) => html`<u style="background:${typeColor(d, s.typeId)}"></u>`)}${tasks.some((t) => t.date === iso && !t.done) ? html`<u class="t"></u>` : ''}</i></a>`; })}</div></div>
  <div class="row"><h2>${day ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' }) : 'В этом месяце'}</h2><a class="link" href="#/shoots">Все съёмки</a></div>
  <div class="list">${show.map((s) => shootCard(d, s))}${showT.map((t) => html`<div class="card task ${t.done ? 'off' : ''}"><b>${t.title}</b><span class="sub">${fmtDate(t.date)}${t.time ? ', ' + t.time : ''}</span><div class="chips"><button class="chip" data-act="task-done" data-id="${t.id}">${t.done ? 'Вернуть' : 'Готово'}</button><button class="chip" data-act="del" data-col="tasks" data-id="${t.id}">Удалить</button></div></div>`)}</div>
  ${!show.length && !showT.length ? empty(day ? 'День свободен.' : 'В этом месяце пока ничего.') : ''}
  ${day ? html`<a class="btn" href="#/shoot/new?date=${day}">Новая съёмка на этот день</a><details class="add"><summary>Добавить дело или встречу</summary>${taskForm(day)}</details>` : ''}`;
}
