// Повторы: одинаковые виды объединяются сами, съёмки и клиенты — по кнопке.
import * as store from '../../core/store.js';
import { toast } from '../../core/ui.js';
import { render } from '../../core/router.js';
import { alive, byId, typeMoves, sameClients, sameShoots, joined, strayNames } from '../../rules/index.js';
import { dupsView } from './view.js';
export const relink = async (cols, field, from, to) => { for (const col of cols) for (const x of alive(store.data[col])) if (x[field] === from) await store.save(col, { id: x.id, [field]: to }); };
async function moveType(from, to) { await relink(['shoots', 'packages', 'scripts', 'certs'], 'typeId', from, to); if (byId(store.data.types, from)) await store.remove('types', from); }
export async function tidyTypes() { for (const m of typeMoves(store.data)) await moveType(m.from, m.to); for (const s of strayNames(store.data)) await store.save('shoots', s); await relink(['clients'], 'source', 'Организатор или площадка', 'Работали вместе на одном мероприятии'); }
async function joinShoots(a, b) { await store.save('shoots', joined(a, b)); await relink(['tasks', 'certs', 'reviews'], 'shootId', b.id, a.id); await store.remove('shoots', b.id); }
async function joinClients(keepId, c) {
  await store.save('clients', joined(byId(store.data.clients, keepId), c));
  await relink(['shoots', 'tasks', 'reviews'], 'clientId', c.id, keepId); await relink(['clients'], 'referredBy', c.id, keepId); await relink(['certs'], 'buyerId', c.id, keepId); await relink(['certs'], 'recipientId', c.id, keepId); await store.remove('clients', c.id);
}
export default {
  routes: { dups: dupsView }, nav: { dups: 'settings' },
  actions: {
    async 'dups-all'() {
      if (!confirm('Объединить точные повторы?')) return;
      for (const [keep, ...rest] of sameClients(store.data)) for (const c of rest) await joinClients(keep.id, c);
      for (let p; (p = sameShoots(store.data).sure[0]);) await joinShoots(...p);
      render(); toast('Готово');
    },
    async 'dup-join'(b) { if (!confirm('Объединить эти съёмки?')) return; await joinShoots(byId(store.data.shoots, b.dataset.a), byId(store.data.shoots, b.dataset.b)); render(); },
    async 'dup-keep'(b) { const s = byId(store.data.shoots, b.dataset.a); await store.save('shoots', { id: s.id, notDup: [...(s.notDup || []), b.dataset.b] }); render(); },
  },
  forms: { async 'type-join'(v) { if (!v.from || !v.to || v.from === v.to) throw new Error('Выбери два разных вида'); await moveType(v.from, v.to); render(); toast('Объединено'); } },
};
