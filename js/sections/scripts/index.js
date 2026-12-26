// Скрипты: выбираешь вид съёмки и ведёшь клиента по этапам сверху вниз. Стандартные тексты — в rules/scripts.js.
import * as store from '../../core/store.js';
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { scriptsView, scriptForm, offerForm, talkSteps } from './view.js';
const draw = (f) => { $('#talk-steps').innerHTML = talkSteps(store.data, { type: f.dataset.type, client: f.client.value, hours: f.hours.value, price: f.price.value }); };
const back = (type) => go(`#/scripts${type ? `?type=${type}` : ''}`);
export default {
  routes: { scripts: scriptsView, script: scriptForm, offer: offerForm }, nav: { script: 'scripts', offer: 'scripts' },
  ready() { const f = $('[data-form=talk]'); if (!f) return; draw(f); const on = $('.types .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 16; },
  input(e, f) { if (f && f.dataset.form === 'talk') draw(f); },
  actions: { 'talk-go'(b) { $(`#step-${b.dataset.to}`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } },
  forms: {
    talk() {},
    async script(v, f) { await store.save('scripts', { ...(f.dataset.id && { id: f.dataset.id }), ...v }); back(v.typeId); },
    async offer(v, f) { const p = await store.save('packages', { id: f.dataset.id, text: v.text }); back(p.typeId); },
  },
};
