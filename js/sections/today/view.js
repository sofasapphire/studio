import { html, head, icon, empty } from '../../core/ui.js';
import { dupCount, reminders, todayISO, fmtDate, addDays, alive, byId, moneyOf, settingsOf, scriptsFor, fillScript, STAGES } from '../../rules/index.js';
import { hasRecovery } from '../../core/store.js';
import { shootCard } from '../shoots/view.js';

export const topRight = () => html`<span class="phone"><span data-sync></span><a class="ib" href="#/settings" aria-label="Настройки">${icon('gear')}</a></span>`;
export function todayView(d) {
  const today = todayISO(), st = settingsOf(d), list = reminders(d, today), week = addDays(today, 14);
  const soon = alive(d.shoots).filter((s) => !s.cancelled && s.date >= today && s.date <= week).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1));
  const live = alive(d.shoots).filter((s) => !s.cancelled), month = today.slice(0, 7), inMonth = (x) => (x || '').startsWith(month);
  const got = live.reduce((a, s) => a + (s.payments || []).filter((p) => inMonth(p.date) && !p.certId).reduce((x, p) => x + Number(p.amount), 0), 0)
    + alive(d.certs).filter((c) => inMonth(c.soldOn)).reduce((a, c) => a + Number(c.amount || 0), 0);
  const wait = live.filter((s) => s.stage !== 'lead').reduce((a, s) => a + moneyOf(s).left, 0);
  return html`${head('Сегодня', topRight())}<p class="date">${fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  ${hasRecovery() ? '' : html`<a class="card remind l2" href="#/settings"><b>Создай код восстановления</b><p>Он вернёт доступ, если забудешь пароль.</p></a>`}
  ${dupCount(d) ? html`<a class="card remind l2" href="#/dups"><b>Нашлись повторы: ${dupCount(d)}</b><p>Посмотри и объедини одинаковые съёмки и клиентов.</p></a>` : ''}
  <h2>Напоминания</h2>
  ${list.length ? html`<div class="list">${list.map((r) => remind(d, r))}</div>` : empty('На сегодня всё сделано.')}
  <details class="add"><summary>Добавить дело или встречу</summary>${taskForm(today)}</details>
  <h2>Ближайшие съёмки</h2>
  ${soon.length ? html`<div class="list">${soon.map((s) => shootCard(d, s))}</div>` : empty('На две недели вперёд съёмок нет.', html`<a class="btn small" href="#/shoot/new">Новая съёмка</a>`)}
  <div class="row"><h2>Деньги</h2><a class="link" href="#/finance">Все финансы</a></div><div class="stats"><div><b>${Math.round(got * 100) / 100}</b><span>получено за месяц, ${st.currency}</span></div><div><b>${Math.round(wait * 100) / 100}</b><span>ещё доплатят, ${st.currency}</span></div></div>`;
}
export const taskForm = (date) => html`<form data-form="task" class="panel"><label class="field"><span>Что сделать</span><input name="title" required></label>
  <div class="two"><label class="field"><span>Дата</span><input type="date" name="date" value="${date}" required></label><label class="field"><span>Время</span><input type="time" name="time"></label></div><button class="btn small">Добавить</button></form>`;
function remind(d, r) {
  const s = r.shootId && byId(d.shoots, r.shootId), texts = r.script && s ? scriptsFor(d, r.script, s.typeId) : [], sc = texts.find((x) => x.id === r.scriptId) || texts[0];
  const to = r.taskId ? `#/task/${r.taskId}` : r.certId ? `#/cert/${r.certId}` : r.kind === 'promo' && r.promoId ? '#/promos' : r.shootId ? `#/shoot/${r.shootId}` : r.clientId ? `#/client/${r.clientId}` : '';
  return html`<div class="card remind l${r.level}">${to ? html`<a href="${to}"><b>${r.name}</b></a>` : html`<b>${r.name}</b>`}<p>${r.title}</p>
    ${sc ? html`<details><summary>Текст сообщения</summary><p class="msg">${fillScript(sc.text, d, s)}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details>` : ''}
    <div class="chips">${r.done ? html`<button class="chip" data-act="mark" data-id="${r.shootId}" data-field="${r.done}">Сообщение отправлено</button>` : ''}
    ${r.stage ? html`<button class="chip" data-act="stage" data-id="${r.shootId}" data-stage="${r.stage}">${STAGES.find((x) => x.id === r.stage).name}</button>` : ''}
    ${r.taskId ? html`<button class="chip" data-act="task-done" data-id="${r.taskId}">Готово</button>` : ''}</div></div>`;
}
