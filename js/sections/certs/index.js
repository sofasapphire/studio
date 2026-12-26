// Сертификаты: кто купил, кто пришёл, срок, использование. Расчёты — в rules/certs.js, привязка к съёмке — useCert в sections/shoots.
import * as store from '../../core/store.js';
import { toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { resolveClient, findClient } from '../../core/people.js';
import { byId, todayISO, num, certUntil } from '../../rules/index.js';
import { certsView, certForm } from './view.js';
export default {
  routes: { certs: certsView, cert: certForm }, nav: { cert: 'certs' },
  input(e, f) {
    // Дата покупки сдвигает срок, пока его не поправили вручную.
    if (f && f.dataset.form === 'cert' && e.target.name === 'soldOn' && f.soldOn.value) {
      if (f.validUntil.value === certUntil(f.dataset.sold || f.soldOn.defaultValue)) f.validUntil.value = certUntil(f.soldOn.value);
      f.dataset.sold = f.soldOn.value;
    }
    if (f && f.dataset.form === 'cert' && e.target.name === 'packageId') { const p = byId(store.data.packages, f.packageId.value); if (p && num(p.price)) f.amount.value = p.price; if (p && p.typeId) f.typeId.value = p.typeId; }
  },
  actions: {
    async 'cert-used'(b) { await store.save('certs', { id: b.dataset.id, usedOn: todayISO() }); go(`#/cert/${b.dataset.id}`); },
    async 'cert-mark'(b) { await store.save('certs', { id: b.dataset.id, [b.dataset.field]: todayISO() }); render(); },
    async 'cert-from'(b) {
      const s = byId(store.data.shoots, b.dataset.id), note = (s.comments || []).map((x) => x.text).join('\n'); if (!confirm('Перенести в сертификаты? Из съёмок запись уйдёт.')) return;
      await store.save('certs', { buyerId: s.clientId, recipient: '', typeId: s.typeId || '', amount: num(s.price), soldOn: s.date, validUntil: '', note }); await store.remove('shoots', s.id); render(); toast('Перенесено');
    },
  },
  forms: {
    async cert(v, f) {
      const old = byId(store.data.certs, f.dataset.id), { buyer, ...rest } = v, r = { ...(old && { id: old.id }), ...rest, amount: v.amount === '' ? '' : Number(v.amount), buyerId: await resolveClient(buyer, old && old.buyerId) };
      // До съёмки получатель может быть просто именем; карточка создаётся, когда человек пришёл.
      if ('recipient' in v) { r.recipient = v.recipient.trim(); r.recipientId = v.usedOn ? await resolveClient(r.recipient, old && old.recipientId) : (findClient(store.data, r.recipient).client || {}).id || ''; }
      await store.save('certs', r); go('#/certs');
    },
  },
};
