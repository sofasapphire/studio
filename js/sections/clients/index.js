// Картотека клиентов: таблица с фильтром, карточка, форма.
import * as store from '../../core/store.js';
import { $, nick } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { byId } from '../../rules/index.js';
import { clientsView, clientForm, clientsList, filter, resetFilter } from './view.js';
import { clientCard, links, MAX_PEOPLE } from './card.js';
// Поля карточки сохраняются сами через полсекунды после ввода; экран не перерисовывается, чтобы не сбить курсор.
const timers = new Map(), NICKS = ['instagram', 'telegram', 'nick'];
function quickSave(f) {
  const { id, person } = f.dataset, key = `${id}/${person || ''}`, v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, NICKS.includes(k) ? nick(x) : x.trim()])), mark = $('[data-saved]', f);
  if (person && !v.name) delete v.name;
  f.querySelectorAll('[data-link]').forEach((x) => { x.innerHTML = [links(x.dataset.link, v[x.dataset.link])].flat().join(''); }); mark.textContent = '';
  clearTimeout(timers.get(key)); timers.set(key, setTimeout(async () => {
    const c = byId(store.data.clients, id); if (!c || c.deleted) return;
    const people = c.people || [], known = people.some((p) => p.id === person);
    if (person && !known && !v.name) { mark.textContent = Object.values(v).some(Boolean) ? 'Впиши имя, чтобы сохранить' : ''; return; }
    await store.save('clients', person ? { id, people: known ? people.map((p) => (p.id === person ? { ...p, ...v } : p)) : [...people, { id: person, ...v }] } : { id, ...v }); mark.textContent = 'Сохранено';
  }, 500));
}
export default {
  routes: { clients: clientsView, client: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? clientForm(d, id, q) : clientCard(d, id)) },
  nav: { client: 'clients' },
  input(e, f) {
    if (f && f.dataset.form === 'client-quick') { quickSave(f); return; }
    if (f && f.dataset.form === 'client' && e.target.name === 'kind') f.dataset.kind = e.target.value;
    if (e.target.closest('[data-clients]')) { filter[e.target.name] = e.target.value; $('#clients-list').innerHTML = clientsList(store.data); } },
  actions: {
    'clients-reset'() { resetFilter(); render(); },
    async 'person-add'(b) {
      const c = byId(store.data.clients, b.dataset.id), people = c.people || []; if (people.length >= MAX_PEOPLE) return;
      const p = { id: store.uid(), name: 'Имя', phone: '', nick: '', birthday: '' }; await store.save('clients', { id: c.id, kind: c.kind === 'org' ? 'org' : 'pair', people: [...people, p] }); render();
      const x = $(`[data-person="${p.id}"] [name=name]`); if (x) { x.focus(); x.select(); }
    },
    async 'person-split'(b) {
      const c = byId(store.data.clients, b.dataset.id), p = c.people.find((x) => x.id === b.dataset.person); if (!confirm(`Завести для «${p.name}» отдельную карточку? Прошлые съёмки останутся в «${c.name}».`)) return;
      const s = await store.save('clients', { name: p.name, phone: p.phone, telegram: p.nick, birthday: p.birthday, note: `Раньше в карточке «${c.name}»` }); await store.save('clients', { id: c.id, people: c.people.filter((x) => x !== p) }); go(`#/client/${s.id}`);
    },
  },
  forms: {
    'client-quick'(v, f) { quickSave(f); },
    async client(v, f) {
      const r = Object.fromEntries(['kind', 'name', 'about', 'phone', 'source', 'birthday', 'note', 'terms'].map((k) => [k, (v[k] || '').trim()]));
      const people = v.kind === 'person' ? [] : [0, 1, 2, 3, 4].filter((i) => (v['pname' + i] || '').trim()).map((i) => ({ id: v['pid' + i] || store.uid(), name: v['pname' + i].trim(), phone: v['pphone' + i], nick: nick(v['pnick' + i]), birthday: v['pbirthday' + i] }));
      const s = await store.save('clients', { ...(f.dataset.id && { id: f.dataset.id }), ...r, people, everyDays: Number(v.everyDays) || '', noPromo: !v.promo, discount: v.discount === '' ? '' : Number(v.discount), telegram: nick(v.telegram), instagram: nick(v.instagram) }); go(`#/client/${s.id}`);
    },
  },
};
