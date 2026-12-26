import * as store from '../../core/store.js';
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { calcView, calcUpdate, calcLink } from './view.js';
export default {
  routes: { calc: calcView }, nav: { calc: 'price' },
  ready() { const f = $('[data-form=calc]'); if (f) calcUpdate(f, store.data, ''); },
  input(e, f) { if (f && f.dataset.form === 'calc') calcUpdate(f, store.data, e.target.name); },
  forms: { async calc(v, f) { go(calcLink(f)); } },
};
