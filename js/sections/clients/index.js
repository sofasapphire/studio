// Картотека клиентов: таблица с фильтром, карточка, форма.
import * as store from '../../core/store.js';
import { $, html, nick } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { relink } from '../dups/index.js';
import { findReferrer, clientName } from '../../core/people.js';
import { alive, byId, clientKind, isReferral, norm, withName } from '../../rules/index.js';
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
  await relink(['tasks', 'reviews'], 'clientId', c.id, to.id); await relink(['clients'], 'referredBy', c.id, to.id); await relink(['certs'], 'buyerId', c.id, to.id); await relink(['certs'], 'recipientId', c.id, to.id); await store.remove('clients', c.id); go(`#/client/${to.id}`);
}
// Пара или организация снова становится одним клиентом: контакты первого человека заполняют пустые поля, остальные люди остаются в заметках.
function dissolve(c) {
  const [first, ...rest] = c.people, own = { phone: c.phone || first.phone || '', telegram: c.telegram || first.nick || '', instagram: c.instagram || first.instagram || '', birthday: c.birthday || first.birthday || '' };
  const lost = [first, ...rest].map((p) => [p.name, p.phone !== own.phone && p.phone, p.nick !== own.telegram && p.nick, p.instagram !== own.instagram && p.instagram, p.birthday && p.birthday !== own.birthday && p.birthday.split('-').reverse().join('.')].filter(Boolean).join(' ')).filter((x) => x && x !== c.name);
  return { ...own, people: [], note: [c.note, ...lost].filter(Boolean).join('\n') };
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
// Карточка клиента становится парой: контакты переходят к первому человеку, съёмки и всё остальное остаются на месте.
async function makePair(id, name) {
  const d = store.data, c = byId(d.clients, id); if (!name) throw new Error('Впиши имя второго человека');
  const same = alive(d.clients).filter((x) => x.id !== id && clientKind(x) === 'person' && norm(x.name) === norm(name));
  const other = same.length === 1 && confirm(`Карточка «${same[0].name}» уже есть. Это тот же человек? Если да, его контакты и съёмки перейдут в пару, а отдельной карточки больше не будет.`) ? same[0] : null;
  const own = (c.people || []).length ? c.people : [{ id: store.uid(), name: c.name, phone: c.phone || '', nick: c.telegram || '', instagram: c.instagram || '', birthday: c.birthday || '' }];
  const clean = (c.people || []).length ? {} : { phone: '', telegram: '', instagram: '', birthday: '' };
  await store.save('clients', { id, kind: 'pair', name: `${c.name} и ${other ? other.name : name}`, ...clean, people: other ? own : [...own, { id: store.uid(), name, phone: '', nick: '', instagram: '', birthday: '' }] });
  if (other) { await addInto(id, other); await moveAll(other, byId(store.data.clients, id)); }
  render();
}
// Новая организация из карточки клиента. Если в карточке есть контакты, это человек: он становится ответственным. Иначе название уходит только в описание съёмок.
async function moveToNewOrg(id, title) {
  const d = store.data, c = byId(d.clients, id); if (!title) throw new Error('Впиши название организации');
  if (alive(d.clients).some((x) => x.id !== id && clientKind(x) === 'org' && norm(x.name) === norm(title))) throw new Error('Такая организация уже есть. Выбери её в списке');
  const n = alive(d.shoots).filter((x) => x.clientId === id).length, own = c.phone || c.telegram || c.instagram || c.birthday;
  if (!confirm(`Создать организацию «${title}» и перенести в неё «${c.name}»? Съёмок перейдёт: ${n}. Отдельной карточки больше не будет.`)) return;
  const main = own ? [{ id: store.uid(), name: c.name, phone: c.phone || '', nick: c.telegram || '', instagram: c.instagram || '', birthday: c.birthday || '' }] : [];
  const to = await store.save('clients', { kind: 'org', name: title, people: [...main, ...(c.people || [])], source: c.source || '', referredBy: c.referredBy || '', terms: c.terms || '', note: [c.about, c.note].filter(Boolean).join('\n') });
  await moveAll(c, to, true);
}
export default {
  routes: { clients: clientsView, client: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? clientForm(d, id, q) : clientCard(d, id)) },
  nav: { client: 'clients' },
  input(e, f) {
    if (f && f.dataset.form === 'client-quick') { quickSave(f); return; }
    if (f && f.dataset.form === 'client' && e.target.name === 'source') f.dataset.ref = isReferral(e.target.value) ? 'yes' : 'no';
    if (f && f.dataset.form === 'client-into' && e.target.name === 'into') { const hint = { new: 'Название организации', newpair: 'Имя второго человека' }[e.target.value]; f.dataset.fresh = hint ? 'yes' : 'no'; if (hint) { f.title.placeholder = hint; f.title.setAttribute('aria-label', hint); f.title.focus(); } }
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
      if (v.into === 'newpair') { await makePair(f.dataset.id, v.title.trim()); return; }
      if (v.into === 'new') { await moveToNewOrg(f.dataset.id, v.title.trim()); return; }
      const c = byId(store.data.clients, f.dataset.id), to = byId(store.data.clients, v.into); if (!to) throw new Error('Выбери карточку'); if (clientKind(to) === 'org') { await moveToOrg(c.id, to.id); return; };
      if (!confirm(`Добавить «${c.name}» в «${to.name}»? Контакты и съёмки перейдут туда, отдельной карточки больше не будет.`)) return;
      await addInto(to.id, c); await moveAll(c, to);
    },
    async client(v, f) {
      if (f.dataset.id) {
        const old = byId(store.data.clients, f.dataset.id), alone = v.kind === 'person' && (old.people || []).length;
        await store.save('clients', { id: old.id, kind: v.kind, name: v.name.trim(), discount: v.discount === '' ? '' : Number(v.discount), everyDays: Number(v.everyDays) || '', noPromo: !v.promo, ...(f.write && { noWrite: !v.write }), ...(alone && dissolve(old)) });
        if (!(v.org && await moveToOrg(old.id, v.org))) go(`#/client/${old.id}`); return;
      }
      const ref = isReferral(v.source) ? findReferrer(store.data, v.referrer, '', '') : { id: '' }; if (ref.error) throw new Error(`Кто посоветовал: ${ref.error}`);
      const alone = v.kind === 'person', r = { kind: v.kind, name: v.name.trim(), phone: alone ? v.phone.trim() : '', birthday: alone ? v.birthday : '', telegram: nick(v.telegram), instagram: nick(v.instagram), source: v.source, referredBy: ref.id, note: v.note.trim() };
      if (alone && v.into) { const to = await addInto(v.into, r); go(`#/client/${to.id}`); return; }
      const people = [0, 1].slice(0, { pair: 2, org: 1 }[v.kind] || 0).filter((i) => v['pname' + i].trim() || v['pphone' + i].trim()).map((i) => ({ id: store.uid(), name: v['pname' + i].trim() || 'Имя', phone: v['pphone' + i].trim(), nick: '', instagram: '', birthday: '' }));
      const s = await store.save('clients', { ...r, people }); go(`#/client/${s.id}`);
    },
  },
};
