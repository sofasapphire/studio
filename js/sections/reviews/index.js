// Отзывы клиентов: { name, kind — вид съёмки текстом, text, date, onSite, clientId, shootId }. Хранятся здесь, на сайт переносятся вручную.
import * as store from '../../core/store.js';
import { copy, toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { clientName, findClient } from '../../core/people.js';
import { byId, lastShoot, todayISO } from '../../rules/index.js';
import { reviewsView, reviewForm } from './view.js';
const find = (id) => byId(store.data.reviews, id);
export default {
  routes: { reviews: reviewsView, review: reviewForm }, nav: { review: 'reviews' },
  actions: {
    async 'review-copy'(b) { const r = find(b.dataset.id); await copy(`${r.text}\n\n${[r.name, r.kind].filter(Boolean).join(', ')}`, b); },
    async 'review-site'(b) { const r = find(b.dataset.id); await store.save('reviews', { id: r.id, onSite: !r.onSite }); render(); },
  },
  forms: {
    // Отзыв прямо из карточки клиента: подпись и вид съёмки подставляются сами.
    async 'client-review'(v, f) {
      const d = store.data, id = f.dataset.id, s = lastShoot(d, id, todayISO()), text = v.text.trim(); if (!text) throw new Error('Впиши отзыв');
      await store.save('reviews', { name: clientName(d, id), kind: s ? (byId(d.types, s.typeId) || {}).name || '' : '', text, date: todayISO(), onSite: false, clientId: id, shootId: s ? s.id : '' }); render(); toast('Отзыв сохранён');
    },
    async review(v, f) {
      const clientId = f.dataset.client || (findClient(store.data, v.name).client || {}).id || '';
      await store.save('reviews', { ...(f.dataset.id && { id: f.dataset.id }), name: v.name.trim(), kind: v.kind.trim(), text: v.text.trim(), date: v.date, onSite: !!v.onSite, shootId: f.dataset.shoot, clientId }); go(f.dataset.back);
    },
  },
};
