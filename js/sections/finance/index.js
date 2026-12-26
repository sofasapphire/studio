// Финансы: доход и средние по видам, месяцам, годам. Расчёты — в rules/finance.js.
import { go } from '../../core/router.js';
import { financeView } from './view.js';
export default {
  routes: { finance: financeView },
  input(e, f) { if (f && f.dataset.form === 'finance') go(`#/finance?${new URLSearchParams({ y: f.y.value, m: f.y.value === 'all' || !f.m ? '' : f.m.value, type: f.type.value })}`); },
  forms: { finance() {} },
};
