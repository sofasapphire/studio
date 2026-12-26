import { html, head, field, select, empty } from '../../core/ui.js';
import { isReferral, clientTypes, ownPaid, clientKind, CLIENT_KINDS, norm, alive, todayISO, daysBetween, byId, settingsOf, typesOf } from '../../rules/index.js';
import { clientField } from '../../core/people.js';
import { clientTabs } from '../orgs/view.js';
import { topRight } from '../today/view.js';
// Откуда пришёл клиент. Вписанное раньше своими словами остаётся в списке отдельным пунктом.
const SOURCES = ['Instagram', 'Рекомендация', 'Были знакомы', 'Гость с моей съёмки', 'Подарочный сертификат', 'Telegram', 'TikTok', 'Threads', 'ВКонтакте', 'Сайт', 'Поиск в интернете', 'Реклама', 'Коллега-фотограф', 'Организатор или площадка', 'Другое'];
const sourcesOf = (d) => { const own = new Map(alive(d.clients).filter((c) => c.source && !SOURCES.some((x) => norm(x) === norm(c.source))).map((c) => [norm(c.source), c.source])); return [...SOURCES, ...own.values()]; };
export function sourceSelect(d, value) {
  return html`<select name="source"><option value="">Не указано</option>${sourcesOf(d).map((x) => html`<option value="${x}" ${norm(x) === norm(value) ? 'selected' : ''}>${x}</option>`)}</select>`;
}
// Пары и организации, в которые можно добавить человека.
export const pairSelect = (d, blank) => groupSelect(d, blank, ['pair']);
export function groupSelect(d, blank, kinds = ['pair', 'org']) {
  const list = (k) => alive(d.clients).filter((c) => clientKind(c) === k).sort((a, b) => a.name.localeCompare(b.name, 'ru')), part = (name, k) => (list(k).length ? html`<optgroup label="${name}">${list(k).map((c) => html`<option value="${c.id}">${c.name}</option>`)}</optgroup>` : '');
  return kinds.some((k) => list(k).length) ? html`<select name="into" aria-label="Пара или организация"><option value="">${blank}</option>${part('Пары', 'pair')}${kinds.includes('org') ? part('Организации', 'org') : ''}</select>` : '';
}
// Организации, к которым можно отнести съёмки карточки.
export function orgSelect(d, selfId, blank) {
  const list = alive(d.clients).filter((c) => clientKind(c) === 'org' && c.id !== selfId).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return list.length ? html`<select name="org" aria-label="Организация"><option value="">${blank}</option>${list.map((c) => html`<option value="${c.id}">${c.name}</option>`)}</select>` : '';
}
// Фильтр живёт до закрытия приложения: после карточки клиента список остаётся таким же.
const START = { k: '', q: '', year: '', type: '', source: '', when: '', sort: 'new' };
export const filter = { ...START };
export const resetFilter = () => Object.assign(filter, START);
export const PAGE = 50, paging = { n: PAGE }; // сколько строк показано
const HIDDEN = ['type', 'source', 'when']; // на телефоне эти поля свёрнуты
const WHEN = [['', 'Не важно'], ['next', 'Съёмка впереди'], ['m3', 'Были за последние 3 месяца'], ['o6', 'Не были больше полугода'], ['o12', 'Не были больше года'], ['none', 'Съёмок ещё не было']];
const SORT = [['new', 'Сначала новые'], ['old', 'Сначала давние'], ['name', 'По имени'], ['sum', 'По сумме'], ['count', 'По числу съёмок']];
const EDGE = { m3: 91, o6: 182, o12: 365 }, NO_SOURCE = '#none';
const short = (iso) => iso.split('-').reverse().join('.');
// Строка клиента. Если выбран год, съёмки, сумма и виды считаются за него, а последняя и следующая съёмки — всегда за всё время.
function rowsOf(d, today, year) {
  const shoots = new Map(), gifts = new Map(), put = (m, k, x) => m.set(k, [...(m.get(k) || []), x]), inYear = (date) => !year || (date || '').startsWith(year);
  for (const s of alive(d.shoots)) if (!s.cancelled) put(shoots, s.clientId, s);
  for (const x of alive(d.certs)) put(gifts, x.buyerId, x); // купленные сертификаты — тоже деньги клиента и повод подняться в списке
  return alive(d.clients).map((c) => {
    const all = shoots.get(c.id) || [], list = all.filter((s) => inYear(s.date)), certs = (gifts.get(c.id) || []).filter((x) => inYear(x.soldOn)), was = (s) => s.stage !== 'lead' && s.date && s.date <= today, dates = (l) => l.map((s) => s.date || '').sort();
    return { c, shoots: list, last: dates(all.filter(was)).pop() || '', next: dates(all.filter((s) => s.date > today))[0] || '', count: list.filter(was).length, kinds: clientTypes(d, list),
      sum: list.reduce((a, s) => a + ownPaid(s), 0) + certs.reduce((a, x) => a + (Number(x.amount) || 0), 0), recent: [...dates(list), ...certs.map((x) => x.soldOn || '')].sort().pop() || (year ? '' : c.createdOn) || '' };
  });
}
export function clientsList(d) {
  const today = todayISO(), q = filter.q.trim().toLowerCase(), { year, type, source, when } = filter;
  const okWhen = ({ last, next }) => {
    if (!when) return true; if (when === 'next') return !!next; if (when === 'none') return !last && !next; if (!last) return false;
    const ago = daysBetween(last, today); return when === 'm3' ? ago <= EDGE.m3 : ago > EDGE[when] && !next; // у кого съёмка впереди, тот не потерялся
  };
  const list = rowsOf(d, today, year).filter((r) => { const c = r.c;
    return (!filter.k || clientKind(c) === filter.k) && (!year || r.shoots.length) && (!type || r.shoots.some((s) => s.typeId === type)) && (!source || (source === NO_SOURCE ? !c.source : norm(c.source) === source)) && okWhen(r)
      && (!q || [c.name, c.about, r.kinds, c.phone, c.telegram, c.instagram, c.note, ...(c.people || []).flatMap((p) => [p.name, p.phone, p.nick, p.instagram])].join(' ').toLowerCase().includes(q)); });
  const byName = (a, b) => a.c.name.localeCompare(b.c.name, 'ru');
  // Клиенты без съёмок при сортировке по дате всегда в конце.
  const by = { name: () => 0, sum: (a, b) => b.sum - a.sum, count: (a, b) => b.count - a.count, new: (a, b) => (a.recent < b.recent ? 1 : a.recent > b.recent ? -1 : 0), old: (a, b) => (!a.last - !b.last) || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) }[filter.sort];
  list.sort((a, b) => by(a, b) || byName(a, b));
  const on = Object.keys(START).some((k) => !['sort', 'k'].includes(k) && filter[k]), cur = settingsOf(d).currency;
  return html`<p class="row"><b>Найдено: ${list.length}</b>${on ? html`<button class="link" data-act="clients-reset">Сбросить всё</button>` : ''}</p>
  ${list.length ? html`<table class="table people"><thead><tr><th>Имя</th><th>Вид съёмки</th><th>День рождения</th><th>Источник</th><th class="n">Съёмок${year ? ` за ${year}` : ''}</th><th class="n">Оплачено${year ? ` за ${year}` : ''}, ${cur}</th><th>Последняя</th><th>Следующая</th></tr></thead><tbody>${list.slice(0, paging.n).map(({ c, last, next, count, sum, kinds }) => { return html`<tr>
    <td><a href="#/client/${c.id}">${c.name}</a>${clientKind(c) === 'org' ? html` <small class="badge">организация</small>` : ''}</td><td class="about ${kinds ? '' : 'nil'}">${kinds || '—'}</td><td data-l="День рождения" class="${c.birthday ? '' : 'nil'}">${c.birthday ? short(c.birthday) : '—'}</td><td data-l="Источник" class="${c.source ? '' : 'nil'}">${c.source || '—'}</td><td data-l="Съёмок" class="n${count ? '' : ' nil'}">${count || '—'}</td><td data-l="Оплачено" class="n${sum ? '' : ' nil'}">${sum ? Math.round(sum).toLocaleString('ru-RU') : '—'}</td><td data-l="Последняя" class="${last ? '' : ' nil'}">${last ? short(last) : '—'}</td><td data-l="Следующая" class="${next ? '' : ' nil'}">${next ? short(next) : '—'}</td></tr>`; })}</tbody></table>${list.length > paging.n ? html`<button class="btn ghost" data-act="clients-more">Показать ещё ${Math.min(PAGE, list.length - paging.n)} из ${list.length - paging.n}</button>` : ''}` : empty(on ? 'Под такой фильтр никто не подходит.' : 'Клиенты появятся здесь сами, когда создашь съёмку.')}`;
}
export function clientsView(d, _, q) {
  filter.k = ['person', 'pair'].includes(q.get('k')) ? q.get('k') : '';
  const mine = alive(d.clients).filter((c) => !filter.k || clientKind(c) === filter.k), n = (f) => mine.filter(f).length, num = (k) => (k ? ` (${k})` : '');
  const ids = new Set(mine.map((c) => c.id)), years = new Map(); for (const s of alive(d.shoots)) if (!s.cancelled && s.date && ids.has(s.clientId)) { const y = s.date.slice(0, 4); years.set(y, (years.get(y) || new Set()).add(s.clientId)); }
  if (!years.has(filter.year)) filter.year = '';
  const chip = (y, name, k) => html`<button class="chip ${filter.year === y ? 'on' : ''}" data-act="clients-year" data-year="${y}" aria-pressed="${filter.year === y ? 'true' : 'false'}">${name}${k ? html` <small>${k}</small>` : ''}</button>`;
  return html`${head('Клиенты', html`${topRight()}<a class="btn small" href="#/client/new${filter.k === 'pair' ? '?kind=pair' : ''}">Добавить</a>`)}
  ${clientTabs(d, filter.k || 'all')}
  ${years.size ? html`<div class="chips types years" role="group" aria-label="Год съёмки">${chip('', 'Все годы')}${[...years].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([y, set]) => chip(y, y, set.size))}</div>` : ''}
  <div class="panel filter" data-clients>${field('Поиск', 'q', filter.q, { type: 'search', ph: 'Имя, вид съёмки, телефон или ник' })}
    <details class="more" ${matchMedia('(min-width:900px)').matches || HIDDEN.some((k) => filter[k]) ? 'open' : ''}><summary>Фильтры</summary><div class="cols">${select('Вид съёмки', 'type', filter.type, [['', 'Все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}${select('Откуда узнал', 'source', filter.source, [['', 'Не важно'], ...sourcesOf(d).map((x) => [norm(x), x + num(n((c) => norm(c.source) === norm(x)))]), [NO_SOURCE, `Не указано${num(n((c) => !c.source))}`]])}${select('Когда снимались', 'when', filter.when, WHEN)}${select('Порядок', 'sort', filter.sort, SORT)}</div></details></div>
  <div id="clients-list">${clientsList(d)}</div>`;
}
const PEOPLE = 5;
export function clientForm(d, id, q) {
  const c = byId(d.clients, id) || { kind: q.get('kind') || 'person' }, kind = clientKind(c), people = c.people || [], org = kind === 'org';
  const person = (i) => { const p = people[i] || {}; return html`<fieldset class="person ${i && !p.name ? 'spare' : ''}"><input type="hidden" name="pid${i}" value="${p.id || ''}">${field('Имя', 'pname' + i, p.name)}${field('Телефон', 'pphone' + i, p.phone, { type: 'tel' })}${field('Ник', 'pnick' + i, p.nick, { ph: '@ник' })}${field('День рождения', 'pbirthday' + i, p.birthday, { type: 'date' })}</fieldset>`; };
  return html`${head(c.id ? 'Изменить клиента' : 'Новый клиент', '', c.id ? `#/client/${id}` : org ? '#/orgs' : '#/clients')}<form data-form="client" data-id="${c.id || ''}" data-kind="${kind}" data-ref="${isReferral(c.source) ? 'yes' : 'no'}" class="panel">
  ${select('Кто это', 'kind', kind, CLIENT_KINDS)}${c.id || !groupSelect(d, '') ? '' : html`<label class="field for-person"><span>Добавить в пару или организацию</span>${groupSelect(d, 'Нет, отдельная карточка')}</label>`}${c.id && orgSelect(d, id, '') ? html`<label class="field"><span>Отнести к организации</span>${orgSelect(d, id, 'Нет, отдельная карточка')}</label>` : ''}${field('Имя или название', 'name', c.name, { required: true, ph: 'Лена и Никита' })}${field('Описание', 'about', c.about, { ph: 'Например, свадьба в Пуще, рыжий пёс' })}${field('Телефон', 'phone', c.phone, { type: 'tel', ph: '+375' })}<div class="two">${field('Telegram', 'telegram', c.telegram, { ph: '@ник' })}${field('Instagram', 'instagram', c.instagram, { ph: '@ник' })}</div>
  <div class="for-group"><h3><span class="for-org">Ответственный человек</span><span class="for-pair">Люди в карточке</span></h3><p class="hint for-pair">Каждого можно выбрать в съёмке отдельно, история и скидка останутся общими.</p>${[0, 1].map(person)}<details class="${people.length > 2 ? '' : 'spare'}" ${people.length > 2 ? 'open' : ''}><summary>Ещё люди</summary>${Array.from({ length: PEOPLE - 2 }, (_, i) => person(i + 2))}</details></div>
  <div class="for-org"><h3>Работа с организацией</h3>${field('Условия', 'terms', c.terms, { area: true, ph: 'Цена, как платят, что отдавать' })}${field('Напоминать, если нет съёмок дольше, дней', 'everyDays', c.everyDays, { type: 'number', min: 0 })}<p class="hint">Оставь пустым, и срок посчитается по прошлым съёмкам.</p></div>
  <label class="field"><span>Откуда пришёл контакт</span>${sourceSelect(d, c.source)}</label><div class="for-ref">${clientField(d, 'Кто посоветовал', 'referrer', c.referredBy, { ph: 'Имя из картотеки' })}<p class="hint">Рекомендация добавится к скидке этого клиента, когда пройдёт съёмка.</p></div><div class="for-person">${field('День рождения', 'birthday', c.birthday, { type: 'date' })}</div>
  ${field('Личная скидка, %', 'discount', c.discount, { type: 'number', mode: 'decimal', min: 0 })}<p class="hint">Если пусто, скидка посчитается по числу съёмок. Организациям считаются только рекомендации.</p>${field('Заметки', 'note', c.note, { area: true })}<label class="tick"><input type="checkbox" name="promo" ${c.noPromo ? '' : 'checked'}> Предлагать акции</label><button class="btn">Сохранить</button></form>`;
}
