// Финансы: доход и средние по видам, месяцам, годам. Расчёты — в rules/finance.js.
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { financeView } from './view.js';
let open = false; // после нажатия на месяц или вид прокрутить к списку съёмок
export default {
  routes: { finance: financeView },
  input(e, f) { if (f && f.dataset.form === 'finance') go(`#/finance?${new URLSearchParams({ y: f.y.value, m: f.y.value === 'all' || !f.m ? '' : f.m.value, type: f.type.value })}`); },
  actions: { 'fin-open'() { open = true; } },
  ready() { if (!open) return; open = false; const list = $('#fin-list'); if (list) requestAnimationFrame(() => list.scrollIntoView({ block: 'start' })); },
  forms: { finance() {} },
};
