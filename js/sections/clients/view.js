import { html, head, field, select, empty, contacts } from '../../core/ui.js';
import { clientAbout, ownPaid, recipientOf, clientKind, CLIENT_KINDS, norm, promosOf, fillPromo, certState, CERT_STATES, alive, typesOf, todayISO, daysBetween, byId, loyaltyOf, moneyOf, settingsOf, fmtDate, plural, scriptsFor, fillScript } from '../../rules/index.js';
import { shootCard, scriptBlock } from '../shoots/view.js';
import { clientTabs, orgBlock } from '../orgs/view.js';
import { topRight } from '../today/view.js';
const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
// Фильтр живёт до закрытия приложения: после карточки клиента список остаётся таким же.
const START = { k: '', q: '', type: '', last: '', source: '', next: '', from: '', to: '', sort: 'new' };
export const filter = { ...START };
export const resetFilter = () => Object.assign(filter, START);
const LAST = [['', 'любая'], ['m1', 'за последний месяц'], ['m3', 'за последние 3 месяца'], ['m6', 'за последние полгода'], ['o6', 'больше полугода назад'], ['o12', 'больше года назад'], ['none', 'ещё не было']];
const SORT = [['new', 'сначала новые'], ['name', 'по имени'], ['old', 'сначала давние'], ['sum', 'по сумме'], ['count', 'по числу съёмок']];
const DAYS = { 1: 30, 3: 91, 6: 182, 12: 365 }, NO_SOURCE = '#none';
const short = (iso) => iso.split('-').reverse().join('.');
function rowsOf(d, today) {
  const info = new Map();
  for (const s of alive(d.shoots)) {
    if (s.cancelled) continue;
    const x = info.get(s.clientId) || { last: '', next: '', types: new Set(), count: 0, sum: 0, shoots: [] }; info.set(s.clientId, x); x.shoots.push(s);
    x.types.add(s.typeId); x.sum += ownPaid(s);
    if (s.stage !== 'lead' && s.date && s.date <= today) { x.count += 1; if (s.date > x.last) x.last = s.date; }
    if (s.date && s.date > today && (!x.next || s.date < x.next)) x.next = s.date;
  }
  // Купленные сертификаты — тоже деньги клиента и повод подняться в списке.
  const gifts = new Map(); for (const x of alive(d.certs)) { const g = gifts.get(x.buyerId) || { sum: 0, on: '' }; g.sum += Number(x.amount) || 0; if ((x.soldOn || '') > g.on) g.on = x.soldOn; gifts.set(x.buyerId, g); }
  return alive(d.clients).map((c) => { const r = { c, last: '', next: '', types: new Set(), count: 0, sum: 0, shoots: [], ...info.get(c.id) }, g = gifts.get(c.id); if (g) r.sum += g.sum; r.about = clientAbout(d, c, r.shoots); r.recent = [r.next, r.last, g ? g.on : ''].sort().pop() || c.createdOn || ''; return r; });
}
export function clientsList(d) {
  const today = todayISO(), q = filter.q.trim().toLowerCase(), all = rowsOf(d, today);
  const okDate = (last) => {
    if ((filter.from && !(last >= filter.from)) || (filter.to && !(last && last <= filter.to))) return false;
    if (!filter.last) return true;
    if (filter.last === 'none' || !last) return filter.last === 'none' && !last;
    const ago = daysBetween(last, today), edge = DAYS[filter.last.slice(1)];
    return filter.last[0] === 'm' ? ago <= edge : ago > edge;
  };
  const list = all.filter(({ c, last, next, types, about }) => (!q || [c.name, about, c.phone, c.telegram, c.instagram, c.note, ...(c.people || []).flatMap((p) => [p.name, p.phone, p.nick])].join(' ').toLowerCase().includes(q)) && (!filter.k || clientKind(c) !== 'org') && (!filter.type || types.has(filter.type)) && okDate(last)
    && (!filter.source || (filter.source === NO_SOURCE ? !c.source : norm(c.source) === filter.source)) && (!filter.next || (filter.next === 'yes') === !!next));
  const byName = (a, b) => a.c.name.localeCompare(b.c.name, 'ru');
  // Клиенты без съёмок при сортировке по дате всегда в конце.
  const by = { name: () => 0, sum: (a, b) => b.sum - a.sum, count: (a, b) => b.count - a.count, new: (a, b) => (a.recent < b.recent ? 1 : a.recent > b.recent ? -1 : 0), old: (a, b) => (!a.last - !b.last) || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) }[filter.sort];
  list.sort((a, b) => by(a, b) || byName(a, b));
  const on = Object.keys(START).some((k) => !['sort', 'k'].includes(k) && filter[k]), cur = settingsOf(d).currency;
  return html`<p class="row"><b>Найдено: ${list.length}</b>${on ? html`<button class="link" data-act="clients-reset">Сбросить фильтр</button>` : ''}</p>
  ${list.length ? html`<table class="table people"><thead><tr><th>Имя</th><th>Описание</th><th>День рождения</th><th>Источник</th><th class="n">Съёмок</th><th class="n">Оплачено, ${cur}</th><th>Последняя</th><th>Следующая</th></tr></thead><tbody>${list.map(({ c, last, next, count, sum, about }) => { return html`<tr>
    <td><a href="#/client/${c.id}">${c.name}</a>${clientKind(c) === 'org' ? html` <small class="badge">организация</small>` : ''}</td><td class="about ${about ? '' : 'nil'}">${about || '—'}</td><td data-l="День рождения" class="${c.birthday ? '' : 'nil'}">${c.birthday ? short(c.birthday) : '—'}</td><td data-l="Источник" class="${c.source ? '' : 'nil'}">${c.source || '—'}</td><td data-l="Съёмок" class="n${count ? '' : ' nil'}">${count || '—'}</td><td data-l="Оплачено" class="n${sum ? '' : ' nil'}">${sum ? Math.round(sum).toLocaleString('ru-RU') : '—'}</td><td data-l="Последняя" class="${last ? '' : ' nil'}">${last ? short(last) : '—'}</td><td data-l="Следующая" class="${next ? '' : ' nil'}">${next ? short(next) : '—'}</td></tr>`; })}</tbody></table>` : empty(on ? 'Под такой фильтр никто не подходит.' : 'Клиенты появятся здесь сами, когда создашь съёмку.')}`;
}
export function clientsView(d, _, q) {
  filter.k = q.get('k') || '';
  const sources = new Map(alive(d.clients).filter((c) => c.source).map((c) => [norm(c.source), c.source]));
  return html`${head('Клиенты', html`${topRight()}<a class="btn small" href="#/client/new">Добавить</a>`)}
  ${clientTabs(d, filter.k || 'all')}
  <div class="panel filter" data-clients>${field('Поиск', 'q', filter.q, { type: 'search', ph: 'Имя, описание, телефон или ник' })}
    <details class="more" ${matchMedia('(min-width:900px)').matches || Object.keys(START).some((k) => !['q', 'sort', 'k'].includes(k) && filter[k]) ? 'open' : ''}><summary>Фильтры</summary><div class="cols">${select('Вид съёмки', 'type', filter.type, [['', 'все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}${select('Откуда узнал', 'source', filter.source, [['', 'любой источник'], ...sources, [NO_SOURCE, 'не указан']])}${select('Следующая съёмка', 'next', filter.next, [['', 'любая'], ['yes', 'назначена'], ['no', 'не назначена']])}${select('Последняя съёмка', 'last', filter.last, LAST)}${field('Последняя с', 'from', filter.from, { type: 'date' })}${field('по', 'to', filter.to, { type: 'date' })}${select('Порядок', 'sort', filter.sort, SORT)}</div></details></div>
  <div id="clients-list">${clientsList(d)}</div>`;
}
export function clientView(d, id) {
  const c = byId(d.clients, id); if (!c) return html`${head('Клиент', '', '#/clients')}${empty('Клиент не найден.')}`;
  const l = loyaltyOf(d, id), st = settingsOf(d), shoots = alive(d.shoots).filter((s) => s.clientId === id).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
  const paid = shoots.reduce((a, s) => a + ownPaid(s), 0) + alive(d.certs).filter((x) => x.buyerId === id).reduce((a, x) => a + (Number(x.amount) || 0), 0), next = [...st.loyalty].sort((a, b) => a.from - b.from).find((x) => x.from > l.count);
  const org = clientKind(c) === 'org', certs = alive(d.certs).filter((x) => x.buyerId === id), gifts = alive(d.certs).filter((x) => x.buyerId !== id && recipientOf(d, x) === id), who = (cid) => (byId(d.clients, cid) || {}).name, tasks = alive(d.tasks).filter((x) => x.clientId === id && !x.done);
  return html`${head(c.name, html`<a class="link" href="#/client/${id}/edit">Изменить</a>`, org ? '#/orgs' : '#/clients')}
  <section class="panel"><div class="chips">${contacts(c).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}</div>
    <p class="sub">${[c.phone, c.source && 'Источник: ' + c.source, c.birthday && 'День рождения: ' + fmtDate(c.birthday)].filter(Boolean).join(' · ')}</p>${c.about ? html`<p><b>${c.about}</b></p>` : ''}${c.note ? html`<p class="msg">${c.note}</p>` : ''}</section>
  ${(c.people || []).length ? html`<section class="panel"><h2>${org ? 'Контактные лица' : 'Люди в карточке'}</h2>${c.people.map((p) => html`<div class="note"><b>${p.name}</b><p class="sub">${[p.phone, p.birthday && 'День рождения: ' + fmtDate(p.birthday)].filter(Boolean).join(' · ')}</p><div class="chips">${contacts({ phone: p.phone, telegram: p.nick }).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}${org ? '' : html`<button class="chip" data-act="person-split" data-id="${id}" data-person="${p.id}">Завести отдельную карточку</button>`}</div></div>`)}</section>` : ''}
  ${org ? orgBlock(d, c) : html`<section class="panel"><div class="row"><h2>Лояльность</h2><b class="big">${l.percent}%</b></div><p class="sub">${word(l.shoots)}${l.certs ? `, куплено сертификатов: ${l.certs}` : ''}, оплачено ${paid} ${st.currency}. ${l.manual ? 'Скидка задана вручную.' : next ? `Скидка ${next.percent}% откроется через ${next.from - l.count}: считаются съёмки и купленные сертификаты.` : 'Самый высокий уровень.'}</p><a class="link" href="#/calc?client=${id}">Посчитать скидку</a></section>
  <a class="btn" href="#/shoot/new?client=${id}">Новая съёмка</a>
  <h2>История</h2>${shoots.length ? html`<div class="list">${shoots.map((s) => shootCard(d, s))}</div>` : empty('Съёмок ещё не было.')}`}
  ${certs.length || gifts.length ? html`<section class="panel"><h2>Сертификаты</h2>${certs.map((x) => { const to = recipientOf(d, x) === id ? 'себе' : who(recipientOf(d, x)) || x.recipient; return html`<p class="row"><a class="link" href="#/cert/${x.id}">Покупка, ${x.amount || 0} ${st.currency}${to === 'себе' ? ', себе' : to ? `, для: ${to}` : ''}</a><span class="sub">${CERT_STATES[certState(x, todayISO())]}</span></p>`; })}${gifts.map((x) => html`<p class="row"><a class="link" href="#/cert/${x.id}">Подарок${who(x.buyerId) ? ` от: ${who(x.buyerId)}` : ''}, ${x.amount || 0} ${st.currency}</a><span class="sub">${CERT_STATES[certState(x, todayISO())]}</span></p>`)}</section>` : ''}
  ${tasks.length ? html`<section class="panel"><h2>Обещания и дела</h2>${tasks.map((x) => html`<p><a class="link" href="#/task/${x.id}">${x.title}</a></p>`)}</section>` : ''}
  <div class="chips"><a class="chip" href="#/cert/new?buyer=${id}">Продать сертификат</a><a class="chip" href="#/task/new?client=${id}&promise=1">Добавить обещание</a></div>
  <h2>Написать</h2>${promosOf(d).filter((p) => p.on && !c.noPromo && !org).map((p) => html`<details class="card"><summary>${p.name}${p.percent ? `, ${p.percent}%` : ''}</summary>${scriptBlock('', fillPromo(p, c))}</details>`)}${scriptsFor(d, 'loyalty').map((x) => scriptBlock(x.title, fillScript(x.text, d, { clientId: id })))}
  <p class="foot"><button class="link danger" data-act="del" data-col="clients" data-id="${id}" data-to="#/clients">Удалить клиента</button></p>`;
}
const PEOPLE = 5;
export function clientForm(d, id, q) {
  const c = byId(d.clients, id) || { kind: q.get('kind') || 'person' }, kind = clientKind(c), people = c.people || [], org = kind === 'org';
  const person = (i) => { const p = people[i] || {}; return html`<fieldset class="person"><input type="hidden" name="pid${i}" value="${p.id || ''}">${field('Имя', 'pname' + i, p.name)}${field('Телефон', 'pphone' + i, p.phone, { type: 'tel' })}${field('Ник', 'pnick' + i, p.nick, { ph: '@ник' })}${field('День рождения', 'pbirthday' + i, p.birthday, { type: 'date' })}</fieldset>`; };
  return html`${head(c.id ? 'Изменить клиента' : 'Новый клиент', '', c.id ? `#/client/${id}` : org ? '#/orgs' : '#/clients')}<form data-form="client" data-id="${c.id || ''}" data-kind="${kind}" class="panel">
  ${select('Кто это', 'kind', kind, CLIENT_KINDS)}${field('Имя или название', 'name', c.name, { required: true, ph: 'Лена и Никита' })}${field('Описание для картотеки', 'about', c.about, { ph: 'Например, свадьба в Пуще, рыжий пёс' })}<p class="hint">Если пусто, соберётся из съёмок: вид, место, пометка.</p>${field('Телефон', 'phone', c.phone, { type: 'tel', ph: '+375' })}<div class="two">${field('Telegram', 'telegram', c.telegram, { ph: '@ник' })}${field('Instagram', 'instagram', c.instagram, { ph: '@ник' })}</div>
  <div class="for-group"><h3>Люди в карточке</h3><p class="hint">Пара, семья или контактные лица. Каждого можно выбрать в съёмке отдельно, история и скидка останутся общими.</p>${[0, 1].map(person)}<details ${people.length > 2 ? 'open' : ''}><summary>Ещё люди</summary>${Array.from({ length: PEOPLE - 2 }, (_, i) => person(i + 2))}</details></div>
  <div class="for-org"><h3>Работа с организацией</h3>${field('Условия', 'terms', c.terms, { area: true, ph: 'Цена, как платят, что отдавать' })}${field('Напоминать, если нет съёмок дольше, дней', 'everyDays', c.everyDays, { type: 'number', min: 0 })}<p class="hint">Оставь пустым, и срок посчитается по прошлым съёмкам.</p></div>
  ${field('Откуда пришёл контакт', 'source', c.source, { ph: 'Рекомендация, Instagram' })}<div class="for-person">${field('День рождения', 'birthday', c.birthday, { type: 'date' })}</div>
  ${field('Личная скидка, %', 'discount', c.discount, { type: 'number', mode: 'decimal', min: 0 })}<p class="hint">Если пусто, скидка посчитается по числу съёмок. Организациям она сама не начисляется.</p>${field('Заметки', 'note', c.note, { area: true })}<label class="tick"><input type="checkbox" name="promo" ${c.noPromo ? '' : 'checked'}> Предлагать акции</label><button class="btn">Сохранить</button></form>`;
}
