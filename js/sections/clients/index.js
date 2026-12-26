// Картотека клиентов: таблица с фильтром, карточка, форма.
import * as store from '../../core/store.js';
import { $, html, nick } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { relink } from '../dups/index.js';
import { findReferrer, clientName } from '../../core/people.js';
import { byId, isReferral, withName } from '../../rules/index.js';
import { clientsView, clientForm, clientsList, filter, resetFilter, paging, PAGE } from './view.js';
import { clientCard, links, refLink, MAX_PEOPLE } from './card.js';
// Поля карточки сохраняются сами через полсекунды после ввода; экран не перерисовывается, чтобы не сбить курсор.
const timers = new Map(), NICKS = ['instagram', 'telegram', 'nick'];
function quickSave(f) {
  const { id, person } = f.dataset, key = `${id}/${person || ''}`, v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, NICKS.includes(k) ? nick(x) : x.trim()])), mark = $('[data-saved]', f);
  if (person && !v.name) delete v.name;
  f.querySelectorAll('[data-link]').forEach((x) => { x.innerHTML = [links(x.dataset.link, v[x.dataset.link])].flat().join(''); }); mark.textContent = '';
  // Рекомендатель хранится как id. Пока имя не совпало с картотекой, прежнее значение не трогаем.
  if ('referrer' in v) {
    const c = byId(store.data.clients, id) || {}, ref = isReferral(v.source) ? findReferrer(store.data, v.referrer, id, c.referredBy) : { id: '' }; delete v.referrer;
    f.dataset.ref = isReferral(v.source) ? 'yes' : 'no'; $('[data-referrer]', f).innerHTML = ref.error ? html`<span class="sub warn">${ref.error}</span>` : html`${refLink(store.data, ref.id)}`; if (!ref.error) v.referredBy = ref.id;
  }
  clearTimeout(timers.get(key)); timers.set(key, setTimeout(async () => {
    const c = byId(store.data.clients, id); if (!c || c.deleted) return;
    const people = c.people || [], known = people.some((p) => p.id === person);
    if (person && !known && !v.name) { mark.textContent = Object.values(v).some(Boolean) ? 'Впиши имя, чтобы сохранить' : ''; return; }
    await store.save('clients', person ? { id, people: known ? people.map((p) => (p.id === person ? { ...p, ...v } : p)) : [...people, { id: person, ...v }] } : { id, ...v }); mark.textContent = 'Сохранено';
  }, 500));
}
// Человек становится частью пары или организации. Всё, чему нет места в полях человека, дописывается в заметки карточки.
async function addInto(intoId, c) {
  const to = byId(store.data.clients, intoId), people = to.people || []; if (people.length >= MAX_PEOPLE) throw new Error(`В карточке «${to.name}» уже ${MAX_PEOPLE} человек`);
  const extra = [c.about, c.note, c.source && `откуда: ${c.source}`, c.referredBy && to.referredBy && `по совету: ${clientName(store.data, c.referredBy)}`, c.discount && `личная скидка ${c.discount}%`].filter(Boolean).join('; ');
  await store.save('clients', { id: to.id, people: [...people, { id: store.uid(), name: c.name, phone: c.phone || '', nick: c.telegram || '', instagram: c.instagram || '', birthday: c.birthday || '' }], ...(c.referredBy && !to.referredBy && c.referredBy !== to.id && { referredBy: c.referredBy, source: 'Рекомендация' }), ...(extra && { note: [to.note, `${c.name}: ${extra}`].filter(Boolean).join('\n') }) });
  return to;
}
// Всё, что было связано с карточкой, переходит к другой, а сама карточка убирается.
async function moveAll(c, to, named) {
  for (const s of store.data.shoots.filter((x) => !x.deleted && x.clientId === c.id)) await store.save('shoots', { id: s.id, clientId: to.id, ...(named ? { about: withName(s.about, c.name) } : { who: s.who || c.name }) });
  if (to.referredBy === c.id) await store.save('clients', { id: to.id, referredBy: '' });
  await relink(['tasks'], 'clientId', c.id, to.id); await relink(['clients'], 'referredBy', c.id, to.id); await relink(['certs'], 'buyerId', c.id, to.id); await relink(['certs'], 'recipientId', c.id, to.id); await store.remove('clients', c.id); go(`#/client/${to.id}`);
}
// Съёмки переходят к организации. Человеком в ней карточка не становится: ответственный один. Контакты и заметки дописываются в заметки организации.
async function moveToOrg(id, orgId) {
  const c = byId(store.data.clients, id), to = byId(store.data.clients, orgId); if (!to) throw new Error('Выбери организацию');
  const n = store.data.shoots.filter((x) => !x.deleted && x.clientId === id).length;
  if (!confirm(`Отнести «${c.name}» к организации «${to.name}»? Съёмок перейдёт: ${n}. Отдельной карточки больше не будет, название уйдёт в описание съёмок.`)) return false;
  const who = (p) => [p.phone, p.telegram || p.nick, p.instagram, p.birthday && `день рождения ${p.birthday.split('-').reverse().join('.')}`], extra = [c.about, ...who(c), ...(c.people || []).map((p) => [p.name, ...who(p)].filter(Boolean).join(' ')), c.terms, c.note, c.source && `откуда: ${c.source}`].filter(Boolean).join('; ');
  if (extra) await store.save('clients', { id: to.id, note: [to.note, `${c.name}: ${extra}`].filter(Boolean).join('\n') });
  await moveAll(c, to, true); return true;
}
export default {
  routes: { clients: clientsView, client: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? clientForm(d, id, q) : clientCard(d, id)) },
  nav: { client: 'clients' },
  input(e, f) {
    if (f && f.dataset.form === 'client-quick') { quickSave(f); return; }
    if (f && f.dataset.form === 'client' && e.target.name === 'source') f.dataset.ref = isReferral(e.target.value) ? 'yes' : 'no';
    if (f && f.dataset.form === 'client' && e.target.name === 'kind') f.dataset.kind = e.target.value;
    if (e.target.closest('[data-clients]')) { filter[e.target.name] = e.target.value; paging.n = PAGE; $('#clients-list').innerHTML = clientsList(store.data); } },
  actions: {
    'clients-reset'() { resetFilter(); paging.n = PAGE; render(); },
    'clients-more'() { paging.n += PAGE; $('#clients-list').innerHTML = clientsList(store.data); },
    'clients-year'(b) { filter.year = b.dataset.year; paging.n = PAGE; render(); },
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
    async 'client-into'(v, f) {
      const c = byId(store.data.clients, f.dataset.id), to = byId(store.data.clients, v.into); if (!to) throw new Error('Выбери пару');
      if (!confirm(`Добавить «${c.name}» в «${to.name}»? Контакты и съёмки перейдут туда, отдельной карточки больше не будет.`)) return;
      await addInto(to.id, c); await moveAll(c, to);
    },
    async 'client-org'(v, f) { await moveToOrg(f.dataset.id, v.org); },
    async client(v, f) {
      const old = byId(store.data.clients, f.dataset.id) || {}, ref = isReferral(v.source) ? findReferrer(store.data, v.referrer, f.dataset.id, old.referredBy) : { id: '' }; if (ref.error) throw new Error(`Кто посоветовал: ${ref.error}`);
      if (!f.dataset.id && v.kind === 'person' && v.into) { const to = await addInto(v.into, { ...v, referredBy: ref.id, name: v.name.trim(), telegram: nick(v.telegram), instagram: nick(v.instagram) }); go(`#/client/${to.id}`); return; }
      const before = old.people || [];
      const r = Object.fromEntries(['kind', 'name', 'about', 'phone', 'source', 'birthday', 'note', 'terms'].map((k) => [k, (v[k] || '').trim()]));
      const people = v.kind === 'person' ? [] : [0, 1, 2, 3, 4].filter((i) => (v['pname' + i] || '').trim()).map((i) => ({ ...before.find((p) => p.id === v['pid' + i]), id: v['pid' + i] || store.uid(), name: v['pname' + i].trim(), phone: v['pphone' + i], nick: nick(v['pnick' + i]), birthday: v['pbirthday' + i] }));
      const s = await store.save('clients', { ...(f.dataset.id && { id: f.dataset.id }), ...r, referredBy: ref.id, people, everyDays: Number(v.everyDays) || '', noPromo: !v.promo, discount: v.discount === '' ? '' : Number(v.discount), telegram: nick(v.telegram), instagram: nick(v.instagram) }); if (v.org && await moveToOrg(s.id, v.org)) return; go(`#/client/${s.id}`);
    },
  },
};
