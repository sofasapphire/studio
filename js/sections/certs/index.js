// Сертификаты: кто купил, для кого, срок, использование.
import * as store from '../../core/store.js';
import { toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { resolveClient } from '../../core/people.js';
import { byId, todayISO, num } from '../../rules/index.js';
import { certsView, certForm } from './view.js';
export default {
  routes: { certs: certsView, cert: certForm }, nav: { cert: 'certs' },
  input(e, f) { if (f && f.dataset.form === 'cert' && e.target.name === 'packageId') { const p = byId(store.data.packages, f.packageId.value); if (p && num(p.price)) f.amount.value = p.price; } },
  actions: {
    async 'cert-used'(b) { await store.save('certs', { id: b.dataset.id, usedOn: todayISO() }); render(); },
    async 'cert-from'(b) {
      const s = byId(store.data.shoots, b.dataset.id), note = (s.comments || []).map((x) => x.text).join('\n'); if (!confirm('Перенести в сертификаты? Из съёмок запись уйдёт.')) return;
      await store.save('certs', { buyerId: s.clientId, recipient: '', amount: num(s.price), soldOn: s.date, validUntil: '', note }); await store.remove('shoots', s.id); render(); toast('Перенесено');
    },
  },
  forms: {
    async cert(v, f) {
      const old = byId(store.data.certs, f.dataset.id), { buyer, ...rest } = v;
      await store.save('certs', { ...(old && { id: old.id }), ...rest, amount: v.amount === '' ? '' : Number(v.amount), buyerId: await resolveClient(buyer, old && old.buyerId) }); go('#/certs');
    },
  },
};
