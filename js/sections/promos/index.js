// Акции и поводы написать клиенту. Стандартные акции — в rules/promos.js.
import * as store from '../../core/store.js';
import { go, render } from '../../core/router.js';
import { byId, promosOf, todayISO } from '../../rules/index.js';
import { promosView, promoForm } from './view.js';
const num = (v) => (v === '' ? '' : Number(v));
export default {
  routes: { promos: promosView, promo: promoForm }, nav: { promo: 'promos' },
  actions: {
    async 'promo-sent'(b) { const c = byId(store.data.clients, b.dataset.id); await store.save('clients', { id: c.id, promoSent: { ...c.promoSent, [b.dataset.promo]: todayISO() } }); render(); },
    async 'promo-never'(b) { if (confirm('Больше не предлагать акции этому клиенту?')) { await store.save('clients', { id: b.dataset.id, noPromo: true }); render(); } },
    async 'promo-on'(b) { const p = promosOf(store.data).find((x) => x.id === b.dataset.id); await store.save('promos', { id: p.id, on: !p.on }); render(); },
  },
  forms: { async promo(v, f) { await store.save('promos', { ...(f.dataset.id ? { id: f.dataset.id } : { on: true }), ...v, beforeDays: num(v.beforeDays), afterDays: num(v.afterDays), percent: num(v.percent) }); go('#/promos'); } },
};
