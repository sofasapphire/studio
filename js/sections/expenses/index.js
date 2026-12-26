// Расходы: форма и список внутри «Финансов». Правила — в rules/expenses.js.
import * as store from '../../core/store.js';
import { html, head, field, select, empty, toast } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { byId, todayISO, settingsOf, fmtDate, EXPENSE_CATS, expenseSum, byCategory, num } from '../../rules/index.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU');
export function expensePanel(d, list, period, cur) {
  const cats = byCategory(list), max = Math.max(1, ...cats.map((x) => x.sum));
  return html`<div id="expenses"><div class="row"><h2>Расходы, ${period}</h2><a class="link" href="#/expense/new">Добавить расход</a></div><section class="panel">${list.length ? html`<p class="lead">Всего ${cash(expenseSum(list))} ${cur}</p><div class="bars">${cats.map((x) => html`<div class="brow"><span>${x.name}</span><b>${cash(x.sum)} ${cur}</b><i class="bar"><i style="width:${(x.sum / max) * 100}%"></i></i></div>`)}</div>
    <details><summary>Все записи: ${list.length}</summary>${list.map((x) => html`<a class="line" href="#/expense/${x.id}"><time>${fmtDate(x.date, { day: 'numeric', month: 'short' })}<small>${x.date.slice(0, 4)}</small></time><span><b>${x.cat}</b><small>${x.note || ''}</small></span><em>${cash(num(x.amount))} ${cur}</em></a>`)}</details>` : html`<p class="sub">Записывай сюда студию, дорогу, технику и рекламу. Тогда будет видно, сколько остаётся на самом деле.</p>`}</section></div>`;
}
function form(d, id) {
  const x = byId(d.expenses, id) || { date: todayISO(), cat: EXPENSE_CATS[0] };
  return html`${head(x.id ? 'Расход' : 'Новый расход', '', '#/finance')}<form data-form="expense" data-id="${x.id || ''}" class="panel">${field(`Сумма, ${settingsOf(d).currency}`, 'amount', x.amount, { type: 'number', mode: 'decimal', min: 0.01, required: true })}${select('На что', 'cat', x.cat, EXPENSE_CATS.map((c) => [c, c]))}${field('Дата', 'date', x.date, { type: 'date', required: true })}${field('Заметка', 'note', x.note, { ph: 'Необязательно' })}<button class="btn">Сохранить</button></form>
  <p class="hint">Доли, указанные в съёмке (ассистенту, на налог), уже вычтены из дохода. Второй раз их записывать не нужно.</p>${x.id ? html`<p class="foot"><span></span><button class="link danger" data-act="del" data-col="expenses" data-id="${x.id}" data-to="#/finance">Удалить</button></p>` : ''}`;
}
export default {
  routes: { expense: (d, id) => (id !== 'new' && !byId(d.expenses, id) ? html`${head('Расход', '', '#/finance')}${empty('Запись не найдена.')}` : form(d, id)) }, nav: { expense: 'finance' },
  forms: { async expense(v, f) { await store.save('expenses', { ...(f.dataset.id && { id: f.dataset.id }), amount: Number(v.amount), cat: v.cat, date: v.date, note: v.note.trim() }); go(`#/finance?y=${v.date.slice(0, 4)}`); toast('Расход записан'); } },
};
