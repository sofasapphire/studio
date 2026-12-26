// Отзывы клиентов: { name, kind — вид съёмки текстом, text, date, onSite, shootId }. Хранятся здесь, на сайт переносятся вручную.
import * as store from '../../core/store.js';
import { toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { byId } from '../../rules/index.js';
import { reviewsView, reviewForm } from './view.js';
const find = (id) => byId(store.data.reviews, id);
export default {
  routes: { reviews: reviewsView, review: reviewForm }, nav: { review: 'reviews' },
  actions: {
    async 'review-copy'(b) { const r = find(b.dataset.id); await navigator.clipboard.writeText(`${r.text}\n\n${[r.name, r.kind].filter(Boolean).join(', ')}`); toast('Скопировано'); },
    async 'review-site'(b) { const r = find(b.dataset.id); await store.save('reviews', { id: r.id, onSite: !r.onSite }); render(); },
  },
  forms: { async review(v, f) { await store.save('reviews', { ...(f.dataset.id && { id: f.dataset.id }), name: v.name.trim(), kind: v.kind.trim(), text: v.text.trim(), date: v.date, onSite: !!v.onSite, shootId: f.dataset.shoot }); go('#/reviews'); } },
};
