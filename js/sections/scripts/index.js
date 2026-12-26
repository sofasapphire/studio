// Скрипты: выбираешь вид съёмки и ведёшь клиента по этапам, на экране один этап. Стандартные тексты — в rules/scripts.js.
import * as store from '../../core/store.js';
import { $ } from '../../core/ui.js';
import { goBack } from '../../core/router.js';
import { scriptsView, scriptForm, offerForm, talkSteps, startTalk, needsSum } from './view.js';
let st = null, src = '';
const form = () => $('[data-form=talk]');
function draw() {
  const f = form(); Object.assign(st, { type: f.type.value, client: f.client.value, hours: f.hours.value, price: f.price.value });
  $('.own', f).hidden = !needsSum(st.stage); $('#talk-steps').innerHTML = talkSteps(store.data, st);
  const on = $('.path .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 16;
}
export default {
  routes: {
    // Выбранное сохраняется, пока правишь текст. При новом заходе начинаем с чистого листа, чтобы не осталось имя прошлого клиента.
    scripts(d, _, q) { if (!st || src !== location.hash || !['scripts', 'script', 'offer'].includes($('#main').dataset.page)) { st = startTalk(d, q); src = location.hash; } return scriptsView(d, st); },
    script: scriptForm, offer: offerForm,
  }, nav: { script: 'scripts', offer: 'scripts' },
  ready() { const f = form(); if (!f) return; if (!f.client.value) f.client.value = st.client; draw(); },
  input(e, f) { if (f && f.dataset.form === 'talk') draw(); },
  actions: { 'talk-go'(b) { st.stage = b.dataset.to; draw(); const top = $('#talk-steps'); if (top.getBoundingClientRect().top < 0) top.scrollIntoView(); } },
  forms: {
    talk() {},
    async script(v, f) { await store.save('scripts', { ...(f.dataset.id && { id: f.dataset.id }), ...v }); if (st) { st.stage = v.stage; if (v.typeId) st.type = v.typeId; } goBack('#/scripts'); },
    async offer(v, f) { await store.save('packages', { id: f.dataset.id, text: v.text }); goBack('#/scripts'); },
  },
};
