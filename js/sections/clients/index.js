// Картотека клиентов: таблица с фильтром, карточка, форма.
import * as store from '../../core/store.js';
import { $, nick } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { clientsView, clientView, clientForm, clientsList, filter, resetFilter } from './view.js';
export default {
  routes: { clients: clientsView, client: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? clientForm(d, id) : clientView(d, id)) },
  nav: { client: 'clients' },
  input(e) { if (e.target.closest('[data-clients]')) { filter[e.target.name] = e.target.value; $('#clients-list').innerHTML = clientsList(store.data); } },
  actions: { 'clients-reset'() { resetFilter(); render(); } },
  forms: {
    async client(v, f) {
      const { promo, ...r } = v, s = await store.save('clients', { ...(f.dataset.id && { id: f.dataset.id }), ...r, noPromo: !promo, name: v.name.trim(), source: v.source.trim(), discount: v.discount === '' ? '' : Number(v.discount), telegram: nick(v.telegram), instagram: nick(v.instagram) }); go(`#/client/${s.id}`);
    },
  },
};
