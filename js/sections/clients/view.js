import { html, head, field, select, empty, contacts } from '../../core/ui.js';
import { norm, promosOf, fillPromo, certState, CERT_STATES, alive, typesOf, todayISO, daysBetween, byId, loyaltyOf, moneyOf, settingsOf, fmtDate, plural, scriptsFor, fillScript } from '../../rules/index.js';
import { shootCard, scriptBlock } from '../shoots/view.js';
import { topRight } from '../today/view.js';
const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
// Фильтр живёт до закрытия приложения: после карточки клиента список остаётся таким же.
const START = { q: '', type: '', last: '', source: '', next: '', from: '', to: '', sort: 'name' };
export const filter = { ...START };
export const resetFilter = () => Object.assign(filter, START);
const LAST = [['', 'любая'], ['m1', 'за последний месяц'], ['m3', 'за последние 3 месяца'], ['m6', 'за последние полгода'], ['o6', 'больше полугода назад'], ['o12', 'больше года назад'], ['none', 'ещё не было']];
const SORT = [['name', 'по имени'], ['new', 'сначала недавние'], ['old', 'сначала давние'], ['sum', 'по сумме'], ['count', 'по числу съёмок']];
const DAYS = { 1: 30, 3: 91, 6: 182, 12: 365 }, NO_SOURCE = '#none';
const short = (iso) => iso.split('-').reverse().join('.');
function rowsOf(d, today) {
  const info = new Map();
  for (const s of alive(d.shoots)) {
    if (s.cancelled) continue;
    const x = info.get(s.clientId) || { last: '', next: '', types: new Set(), count: 0, sum: 0 }; info.set(s.clientId, x);
    x.types.add(s.typeId); x.sum += moneyOf(s).paid;
    if (s.stage !== 'lead' && s.date && s.date <= today) { x.count += 1; if (s.date > x.last) x.last = s.date; }
    if (s.date && s.date > today && (!x.next || s.date < x.next)) x.next = s.date;
  }
  return alive(d.clients).map((c) => ({ c, last: '', next: '', types: new Set(), count: 0, sum: 0, ...info.get(c.id) }));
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
  const list = all.filter(({ c, last, next, types }) => (!q || [c.name, c.phone, c.telegram, c.instagram, c.note].join(' ').toLowerCase().includes(q)) && (!filter.type || types.has(filter.type)) && okDate(last)
    && (!filter.source || (filter.source === NO_SOURCE ? !c.source : norm(c.source) === filter.source)) && (!filter.next || (filter.next === 'yes') === !!next));
  const byName = (a, b) => a.c.name.localeCompare(b.c.name, 'ru');
  // Клиенты без съёмок при сортировке по дате всегда в конце.
  const by = { name: () => 0, sum: (a, b) => b.sum - a.sum, count: (a, b) => b.count - a.count, new: (a, b) => (!a.last - !b.last) || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0), old: (a, b) => (!a.last - !b.last) || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) }[filter.sort];
  list.sort((a, b) => by(a, b) || byName(a, b));
  const on = Object.keys(START).some((k) => k !== 'sort' && filter[k]), cur = settingsOf(d).currency;
  return html`<p class="row"><b>Найдено: ${list.length}</b>${on ? html`<button class="link" data-act="clients-reset">Сбросить фильтр</button>` : ''}</p>
  ${list.length ? html`<table class="table people"><thead><tr><th>Имя</th><th>Телефон</th><th>День рождения</th><th>Источник</th><th class="n">Съёмок</th><th class="n">Оплачено, ${cur}</th><th>Последняя</th><th>Следующая</th></tr></thead><tbody>${list.map(({ c, last, next, count, sum }) => { const l = loyaltyOf(d, c.id); return html`<tr>
    <td><a href="#/client/${c.id}">${c.name}</a>${l.percent ? html` <small class="badge">−${l.percent}%</small>` : ''}</td><td data-l="Телефон">${c.phone || '—'}</td><td data-l="День рождения">${c.birthday ? short(c.birthday) : '—'}</td><td data-l="Источник">${c.source || '—'}</td><td data-l="Съёмок" class="n">${count || '—'}</td><td data-l="Оплачено" class="n">${sum ? Math.round(sum).toLocaleString('ru-RU') : '—'}</td><td data-l="Последняя">${last ? short(last) : '—'}</td><td data-l="Следующая">${next ? short(next) : '—'}</td></tr>`; })}</tbody></table>` : empty(on ? 'Под такой фильтр никто не подходит.' : 'Клиенты появятся здесь сами, когда создашь съёмку.')}`;
}
export function clientsView(d) {
  const sources = new Map(alive(d.clients).filter((c) => c.source).map((c) => [norm(c.source), c.source]));
  return html`${head('Клиенты', html`${topRight()}<a class="btn small" href="#/client/new">Добавить</a>`)}
  <div class="panel filter" data-clients>${field('Поиск', 'q', filter.q, { type: 'search', ph: 'Имя, телефон, ник или заметка' })}
    <details class="more" ${matchMedia('(min-width:900px)').matches || Object.keys(START).some((k) => !['q', 'sort'].includes(k) && filter[k]) ? 'open' : ''}><summary>Фильтры</summary><div class="cols">${select('Вид съёмки', 'type', filter.type, [['', 'все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}${select('Откуда узнал', 'source', filter.source, [['', 'любой источник'], ...sources, [NO_SOURCE, 'не указан']])}${select('Следующая съёмка', 'next', filter.next, [['', 'любая'], ['yes', 'назначена'], ['no', 'не назначена']])}${select('Последняя съёмка', 'last', filter.last, LAST)}${field('Последняя с', 'from', filter.from, { type: 'date' })}${field('по', 'to', filter.to, { type: 'date' })}${select('Порядок', 'sort', filter.sort, SORT)}</div></details></div>
  <div id="clients-list">${clientsList(d)}</div>`;
}
export function clientView(d, id) {
  const c = byId(d.clients, id); if (!c) return html`${head('Клиент', '', '#/clients')}${empty('Клиент не найден.')}`;
  const l = loyaltyOf(d, id), st = settingsOf(d), shoots = alive(d.shoots).filter((s) => s.clientId === id).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
  const paid = shoots.reduce((a, s) => a + moneyOf(s).paid, 0), next = [...st.loyalty].sort((a, b) => a.from - b.from).find((x) => x.from > l.count);
  const certs = alive(d.certs).filter((x) => x.buyerId === id), tasks = alive(d.tasks).filter((x) => x.clientId === id && !x.done);
  return html`${head(c.name, html`<a class="link" href="#/client/${id}/edit">Изменить</a>`, '#/clients')}
  <section class="panel"><div class="chips">${contacts(c).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}</div>
    <p class="sub">${[c.phone, c.source && 'Источник: ' + c.source, c.birthday && 'День рождения: ' + fmtDate(c.birthday)].filter(Boolean).join(' · ')}</p>${c.note ? html`<p class="msg">${c.note}</p>` : ''}</section>
  <section class="panel"><div class="row"><h2>Лояльность</h2><b class="big">${l.percent}%</b></div><p class="sub">${word(l.count)}, оплачено ${paid} ${st.currency}. ${l.manual ? 'Скидка задана вручную.' : next ? `Скидка ${next.percent}% откроется после: ${word(next.from)}.` : 'Самый высокий уровень.'}</p><a class="link" href="#/calc?client=${id}">Посчитать скидку</a></section>
  <a class="btn" href="#/shoot/new?client=${id}">Новая съёмка</a>
  <h2>История</h2>${shoots.length ? html`<div class="list">${shoots.map((s) => shootCard(d, s))}</div>` : empty('Съёмок ещё не было.')}
  ${certs.length || tasks.length ? html`<section class="panel">${certs.length ? html`<h2>Сертификаты</h2>${certs.map((x) => html`<p class="row"><a class="link" href="#/cert/${x.id}">${x.amount || 0} ${st.currency}${x.recipient ? ', для ' + x.recipient : ''}</a><span class="sub">${CERT_STATES[certState(x, todayISO())]}</span></p>`)}` : ''}${tasks.length ? html`<h2>Обещания и дела</h2>${tasks.map((x) => html`<p><a class="link" href="#/task/${x.id}">${x.title}</a></p>`)}` : ''}</section>` : ''}
  <p><a class="btn small ghost" href="#/task/new?client=${id}&promise=1">Добавить обещание</a></p>
  <h2>Написать</h2>${promosOf(d).filter((p) => p.on && !c.noPromo).map((p) => html`<details class="card"><summary>${p.name}${p.percent ? `, ${p.percent}%` : ''}</summary>${scriptBlock('', fillPromo(p, c))}</details>`)}${scriptsFor(d, 'loyalty').map((x) => scriptBlock(x.title, fillScript(x.text, d, { clientId: id })))}
  <p class="foot"><button class="link danger" data-act="del" data-col="clients" data-id="${id}" data-to="#/clients">Удалить клиента</button></p>`;
}
export function clientForm(d, id) {
  const c = byId(d.clients, id) || {};
  return html`${head(c.id ? 'Изменить клиента' : 'Новый клиент', '', c.id ? `#/client/${id}` : '#/clients')}<form data-form="client" data-id="${c.id || ''}" class="panel">
  ${field('Имя', 'name', c.name, { required: true })}${field('Телефон', 'phone', c.phone, { type: 'tel', ph: '+375' })}${field('Telegram', 'telegram', c.telegram, { ph: '@ник' })}${field('Instagram', 'instagram', c.instagram, { ph: '@ник' })}
  ${field('Откуда пришёл контакт', 'source', c.source, { ph: 'Рекомендация, Instagram' })}${field('День рождения', 'birthday', c.birthday, { type: 'date' })}
  ${field('Личная скидка, %', 'discount', c.discount, { type: 'number', mode: 'decimal', min: 0 })}<p class="hint">Оставь пустым, и скидка посчитается по числу съёмок.</p>${field('Заметки', 'note', c.note, { area: true })}<label class="tick"><input type="checkbox" name="promo" ${c.noPromo ? '' : 'checked'}> Предлагать акции</label><button class="btn">Сохранить</button></form>`;
}
