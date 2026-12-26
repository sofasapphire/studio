// Прайс-лист: вид съёмки, что входит, цена. Тексты к пакетам — в разделе «Скрипты».
import * as store from '../../core/store.js';
import { copy } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { byId, offerText } from '../../rules/index.js';
import { priceView, packageForm } from './view.js';
const num = (v) => (v === '' ? '' : Number(v));
export default {
  routes: { price: priceView, package: packageForm }, nav: { package: 'price' },
  actions: { 'price-copy'(b) { copy(offerText(store.data, byId(store.data.packages, b.dataset.id)), b); } },
  forms: { async package(v, f) { await store.save('packages', { ...(f.dataset.id && { id: f.dataset.id }), ...v, price: num(v.price), hours: num(v.hours) }); go('#/price'); } },
};
