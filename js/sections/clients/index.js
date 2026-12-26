// Картотека клиентов: таблица с фильтром, карточка, форма.
import * as store from '../../core/store.js';
import { $, nick } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { byId } from '../../rules/index.js';
import { clientsView, clientView, clientForm, clientsList, filter, resetFilter } from './view.js';
export default {
  routes: { clients: clientsView, client: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? clientForm(d, id, q) : clientView(d, id)) },
  nav: { client: 'clients' },
  input(e, f) {
    if (f && f.dataset.form === 'client' && e.target.name === 'kind') f.dataset.kind = e.target.value;
    if (e.target.closest('[data-clients]')) { filter[e.target.name] = e.target.value; $('#clients-list').innerHTML = clientsList(store.data); } },
  actions: {
    'clients-reset'() { resetFilter(); render(); },
    async 'person-split'(b) {
      const c = byId(store.data.clients, b.dataset.id), p = c.people.find((x) => x.id === b.dataset.person); if (!confirm(`Завести для «${p.name}» отдельную карточку? Прошлые съёмки останутся в «${c.name}».`)) return;
      const s = await store.save('clients', { name: p.name, phone: p.phone, telegram: p.nick, birthday: p.birthday, note: `Раньше в карточке «${c.name}»` }); await store.save('clients', { id: c.id, people: c.people.filter((x) => x !== p) }); go(`#/client/${s.id}`);
    },
  },
  forms: {
    async client(v, f) {
      const r = Object.fromEntries(['kind', 'name', 'about', 'phone', 'source', 'birthday', 'note', 'terms'].map((k) => [k, (v[k] || '').trim()]));
      const people = v.kind === 'person' ? [] : [0, 1, 2, 3, 4].filter((i) => (v['pname' + i] || '').trim()).map((i) => ({ id: v['pid' + i] || store.uid(), name: v['pname' + i].trim(), phone: v['pphone' + i], nick: nick(v['pnick' + i]), birthday: v['pbirthday' + i] }));
      const s = await store.save('clients', { ...(f.dataset.id && { id: f.dataset.id }), ...r, people, everyDays: Number(v.everyDays) || '', noPromo: !v.promo, discount: v.discount === '' ? '' : Number(v.discount), telegram: nick(v.telegram), instagram: nick(v.instagram) }); go(`#/client/${s.id}`);
    },
  },
};
