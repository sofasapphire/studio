import { html, head, field, select, empty } from '../../core/ui.js';
import { clientTypes, ownPaid, clientKind, CLIENT_KINDS, norm, alive, todayISO, daysBetween, byId, settingsOf, typesOf } from '../../rules/index.js';
import { clientTabs } from '../orgs/view.js';
import { topRight } from '../today/view.js';
// Фильтр живёт до закрытия приложения: после карточки клиента список остаётся таким же.
// Откуда пришёл клиент. Вписанное раньше своими словами остаётся в списке отдельным пунктом.
const SOURCES = ['Instagram', 'Рекомендация', 'Были знакомы', 'Гость с моей съёмки', 'Подарочный сертификат', 'Telegram', 'TikTok', 'Threads', 'ВКонтакте', 'Сайт', 'Поиск в интернете', 'Реклама', 'Коллега-фотограф', 'Организатор или площадка', 'Другое'];
export function sourceSelect(d, value) {
  const all = new Map([...SOURCES, ...alive(d.clients).map((c) => c.source), value].filter(Boolean).reverse().map((x) => [norm(x), x])), own = [...all.keys()].filter((k) => !SOURCES.some((x) => norm(x) === k));
  return html`<select name="source"><option value="">Не указано</option>${[...SOURCES, ...own.map((k) => all.get(k))].map((x) => html`<option value="${x}" ${norm(x) === norm(value) ? 'selected' : ''}>${x}</option>`)}</select>`;
}
// Пары и организации, в которые можно добавить человека.
export function groupSelect(d, blank) {
  const list = (k) => alive(d.clients).filter((c) => clientKind(c) === k).sort((a, b) => a.name.localeCompare(b.name, 'ru')), part = (name, k) => (list(k).length ? html`<optgroup label="${name}">${list(k).map((c) => html`<option value="${c.id}">${c.name}</option>`)}</optgroup>` : '');
  return list('pair').length + list('org').length ? html`<select name="into" aria-label="Пара или организация"><option value="">${blank}</option>${part('Пары', 'pair')}${part('Организации', 'org')}</select>` : '';
}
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
  return alive(d.clients).map((c) => { const r = { c, last: '', next: '', types: new Set(), count: 0, sum: 0, shoots: [], ...info.get(c.id) }, g = gifts.get(c.id); if (g) r.sum += g.sum; r.kinds = clientTypes(d, r.shoots); r.recent = [r.next, r.last, g ? g.on : ''].sort().pop() || c.createdOn || ''; return r; });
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
  const list = all.filter(({ c, last, next, types, kinds }) => (!q || [c.name, c.about, kinds, c.phone, c.telegram, c.instagram, c.note, ...(c.people || []).flatMap((p) => [p.name, p.phone, p.nick])].join(' ').toLowerCase().includes(q)) && (!filter.k || clientKind(c) === filter.k) && (!filter.type || types.has(filter.type)) && okDate(last)
    && (!filter.source || (filter.source === NO_SOURCE ? !c.source : norm(c.source) === filter.source)) && (!filter.next || (filter.next === 'yes') === !!next));
  const byName = (a, b) => a.c.name.localeCompare(b.c.name, 'ru');
  // Клиенты без съёмок при сортировке по дате всегда в конце.
  const by = { name: () => 0, sum: (a, b) => b.sum - a.sum, count: (a, b) => b.count - a.count, new: (a, b) => (a.recent < b.recent ? 1 : a.recent > b.recent ? -1 : 0), old: (a, b) => (!a.last - !b.last) || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) }[filter.sort];
  list.sort((a, b) => by(a, b) || byName(a, b));
  const on = Object.keys(START).some((k) => !['sort', 'k'].includes(k) && filter[k]), cur = settingsOf(d).currency;
  return html`<p class="row"><b>Найдено: ${list.length}</b>${on ? html`<button class="link" data-act="clients-reset">Сбросить фильтр</button>` : ''}</p>
  ${list.length ? html`<table class="table people"><thead><tr><th>Имя</th><th>Вид съёмки</th><th>День рождения</th><th>Источник</th><th class="n">Съёмок</th><th class="n">Оплачено, ${cur}</th><th>Последняя</th><th>Следующая</th></tr></thead><tbody>${list.map(({ c, last, next, count, sum, kinds }) => { return html`<tr>
    <td><a href="#/client/${c.id}">${c.name}</a>${clientKind(c) === 'org' ? html` <small class="badge">организация</small>` : ''}</td><td class="about ${kinds ? '' : 'nil'}">${kinds || '—'}</td><td data-l="День рождения" class="${c.birthday ? '' : 'nil'}">${c.birthday ? short(c.birthday) : '—'}</td><td data-l="Источник" class="${c.source ? '' : 'nil'}">${c.source || '—'}</td><td data-l="Съёмок" class="n${count ? '' : ' nil'}">${count || '—'}</td><td data-l="Оплачено" class="n${sum ? '' : ' nil'}">${sum ? Math.round(sum).toLocaleString('ru-RU') : '—'}</td><td data-l="Последняя" class="${last ? '' : ' nil'}">${last ? short(last) : '—'}</td><td data-l="Следующая" class="${next ? '' : ' nil'}">${next ? short(next) : '—'}</td></tr>`; })}</tbody></table>` : empty(on ? 'Под такой фильтр никто не подходит.' : 'Клиенты появятся здесь сами, когда создашь съёмку.')}`;
}
export function clientsView(d, _, q) {
  filter.k = ['person', 'pair'].includes(q.get('k')) ? q.get('k') : '';
  const sources = new Map(alive(d.clients).filter((c) => c.source).map((c) => [norm(c.source), c.source]));
  return html`${head('Клиенты', html`${topRight()}<a class="btn small" href="#/client/new${filter.k === 'pair' ? '?kind=pair' : ''}">Добавить</a>`)}
  ${clientTabs(d, filter.k || 'all')}
  <div class="panel filter" data-clients>${field('Поиск', 'q', filter.q, { type: 'search', ph: 'Имя, вид съёмки, телефон или ник' })}
    <details class="more" ${matchMedia('(min-width:900px)').matches || Object.keys(START).some((k) => !['q', 'sort', 'k'].includes(k) && filter[k]) ? 'open' : ''}><summary>Фильтры</summary><div class="cols">${select('Вид съёмки', 'type', filter.type, [['', 'все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}${select('Откуда узнал', 'source', filter.source, [['', 'любой источник'], ...sources, [NO_SOURCE, 'не указан']])}${select('Следующая съёмка', 'next', filter.next, [['', 'любая'], ['yes', 'назначена'], ['no', 'не назначена']])}${select('Последняя съёмка', 'last', filter.last, LAST)}${field('Последняя с', 'from', filter.from, { type: 'date' })}${field('по', 'to', filter.to, { type: 'date' })}${select('Порядок', 'sort', filter.sort, SORT)}</div></details></div>
  <div id="clients-list">${clientsList(d)}</div>`;
}
const PEOPLE = 5;
export function clientForm(d, id, q) {
  const c = byId(d.clients, id) || { kind: q.get('kind') || 'person' }, kind = clientKind(c), people = c.people || [], org = kind === 'org';
  const person = (i) => { const p = people[i] || {}; return html`<fieldset class="person"><input type="hidden" name="pid${i}" value="${p.id || ''}">${field('Имя', 'pname' + i, p.name)}${field('Телефон', 'pphone' + i, p.phone, { type: 'tel' })}${field('Ник', 'pnick' + i, p.nick, { ph: '@ник' })}${field('День рождения', 'pbirthday' + i, p.birthday, { type: 'date' })}</fieldset>`; };
  return html`${head(c.id ? 'Изменить клиента' : 'Новый клиент', '', c.id ? `#/client/${id}` : org ? '#/orgs' : '#/clients')}<form data-form="client" data-id="${c.id || ''}" data-kind="${kind}" class="panel">
  ${select('Кто это', 'kind', kind, CLIENT_KINDS)}${c.id || !groupSelect(d, '') ? '' : html`<label class="field for-person"><span>Добавить в пару или организацию</span>${groupSelect(d, 'Нет, отдельная карточка')}</label>`}${field('Имя или название', 'name', c.name, { required: true, ph: 'Лена и Никита' })}${field('Описание', 'about', c.about, { ph: 'Например, свадьба в Пуще, рыжий пёс' })}${field('Телефон', 'phone', c.phone, { type: 'tel', ph: '+375' })}<div class="two">${field('Telegram', 'telegram', c.telegram, { ph: '@ник' })}${field('Instagram', 'instagram', c.instagram, { ph: '@ник' })}</div>
  <div class="for-group"><h3><span class="for-org">Ответственный человек</span><span class="for-pair">Люди в карточке</span></h3><p class="hint">Пара, семья или контактные лица. Каждого можно выбрать в съёмке отдельно, история и скидка останутся общими.</p>${[0, 1].map(person)}<details ${people.length > 2 ? 'open' : ''}><summary>Ещё люди</summary>${Array.from({ length: PEOPLE - 2 }, (_, i) => person(i + 2))}</details></div>
  <div class="for-org"><h3>Работа с организацией</h3>${field('Условия', 'terms', c.terms, { area: true, ph: 'Цена, как платят, что отдавать' })}${field('Напоминать, если нет съёмок дольше, дней', 'everyDays', c.everyDays, { type: 'number', min: 0 })}<p class="hint">Оставь пустым, и срок посчитается по прошлым съёмкам.</p></div>
  <label class="field"><span>Откуда пришёл контакт</span>${sourceSelect(d, c.source)}</label><div class="for-person">${field('День рождения', 'birthday', c.birthday, { type: 'date' })}</div>
  ${field('Личная скидка, %', 'discount', c.discount, { type: 'number', mode: 'decimal', min: 0 })}<p class="hint">Если пусто, скидка посчитается по числу съёмок. Организациям она сама не начисляется.</p>${field('Заметки', 'note', c.note, { area: true })}<label class="tick"><input type="checkbox" name="promo" ${c.noPromo ? '' : 'checked'}> Предлагать акции</label><button class="btn">Сохранить</button></form>`;
}
