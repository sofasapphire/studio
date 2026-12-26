import { html, head, field, select, empty, contacts } from '../ui.js';
import { alive, typesOf, todayISO, daysBetween, byId, loyaltyOf, moneyOf, settingsOf, fmtDate, plural, scriptsFor, fillScript } from '../logic.js';
import { shootCard, scriptBlock } from './shoots.js';
import { topRight } from './today.js';
const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
// Фильтр живёт до закрытия приложения: после карточки клиента список остаётся таким же.
const START = { q: '', type: '', last: '', sort: 'name' };
export const filter = { ...START };
export const resetFilter = () => Object.assign(filter, START);
const LAST = [['', 'Любая'], ['m1', 'За последний месяц'], ['m3', 'За последние 3 месяца'], ['m6', 'За последние полгода'], ['o6', 'Больше полугода назад'], ['o12', 'Больше года назад'], ['none', 'Ещё не было']];
const SORT = [['name', 'По имени'], ['new', 'Сначала недавние'], ['old', 'Сначала давние']];
const DAYS = { 1: 30, 3: 91, 6: 182, 12: 365 };
export function clientsList(d) {
  const today = todayISO(), q = filter.q.trim().toLowerCase(), info = new Map();
  for (const s of alive(d.shoots)) {
    if (s.cancelled) continue;
    const x = info.get(s.clientId) || { last: '', types: new Set() }; info.set(s.clientId, x);
    x.types.add(s.typeId);
    if (s.stage !== 'lead' && s.date && s.date <= today && s.date > x.last) x.last = s.date;
  }
  const all = alive(d.clients).map((c) => ({ c, last: '', types: new Set(), ...info.get(c.id) }));
  const okDate = (last) => {
    if (!filter.last) return true;
    if (filter.last === 'none' || !last) return filter.last === 'none' && !last;
    const ago = daysBetween(last, today), edge = DAYS[filter.last.slice(1)];
    return filter.last[0] === 'm' ? ago <= edge : ago > edge;
  };
  const list = all.filter(({ c, last, types }) => (!q || [c.name, c.phone, c.telegram, c.instagram].join(' ').toLowerCase().includes(q)) && (!filter.type || types.has(filter.type)) && okDate(last));
  const byName = (a, b) => a.c.name.localeCompare(b.c.name, 'ru');
  // Клиенты без съёмок при сортировке по дате всегда в конце.
  list.sort((a, b) => (filter.sort === 'name' || a.last === b.last ? byName(a, b) : !a.last ? 1 : !b.last ? -1 : (a.last < b.last ? -1 : 1) * (filter.sort === 'new' ? -1 : 1)));
  const on = q || filter.type || filter.last;
  return html`${on ? html`<p class="row sub"><span>Найдено: ${list.length} из ${all.length}</span><button class="link" data-act="clients-reset">Сбросить</button></p>` : ''}
  <div class="list">${list.map(({ c, last }) => { const l = loyaltyOf(d, c.id); return html`<a class="card" href="#/client/${c.id}"><b>${c.name}</b>${l.percent ? html`<span class="pct">−${l.percent}%</span>` : ''}<span class="sub">${last ? `Последняя съёмка: ${fmtDate(last, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Съёмок ещё не было'}${l.count ? ` · ${word(l.count)}` : ''}</span></a>`; })}</div>
  ${on && !list.length ? empty('Под такой фильтр никто не подходит.') : ''}`;
}
export function clientsView(d) {
  const any = alive(d.clients).length;
  return html`${head('Клиенты', topRight())}
  ${any ? html`<div data-clients><input type="search" name="q" value="${filter.q}" placeholder="Имя, телефон или ник" aria-label="Поиск клиента">
    ${select('Вид съёмки', 'type', filter.type, [['', 'Все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}
    <div class="two">${select('Последняя съёмка', 'last', filter.last, LAST)}${select('Порядок', 'sort', filter.sort, SORT)}</div></div>
  <div id="clients-list">${clientsList(d)}</div>` : empty('Клиенты появятся здесь сами, когда создашь съёмку.')}<a class="btn ghost" href="#/client/new">Добавить клиента</a>`;
}
export function clientView(d, id) {
  const c = byId(d.clients, id); if (!c) return html`${head('Клиент', '', '#/clients')}${empty('Клиент не найден.')}`;
  const l = loyaltyOf(d, id), st = settingsOf(d), shoots = alive(d.shoots).filter((s) => s.clientId === id).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
  const paid = shoots.reduce((a, s) => a + moneyOf(s).paid, 0), next = [...st.loyalty].sort((a, b) => a.from - b.from).find((x) => x.from > l.count);
  return html`${head(c.name, html`<a class="link" href="#/client/${id}/edit">Изменить</a>`, '#/clients')}
  <section class="panel"><div class="chips">${contacts(c).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}</div>
    <p class="sub">${[c.phone, c.source && 'Источник: ' + c.source, c.birthday && 'День рождения: ' + fmtDate(c.birthday)].filter(Boolean).join(' · ')}</p>${c.note ? html`<p class="msg">${c.note}</p>` : ''}</section>
  <section class="panel"><div class="row"><h2>Лояльность</h2><b class="big">${l.percent}%</b></div><p class="sub">${word(l.count)}, оплачено ${paid} ${st.currency}. ${l.manual ? 'Скидка задана вручную.' : next ? `Скидка ${next.percent}% откроется после: ${word(next.from)}.` : 'Самый высокий уровень.'}</p><a class="link" href="#/calc?client=${id}">Посчитать скидку</a></section>
  <a class="btn" href="#/shoot/new?client=${id}">Новая съёмка</a>
  <h2>История</h2>${shoots.length ? html`<div class="list">${shoots.map((s) => shootCard(d, s))}</div>` : empty('Съёмок ещё не было.')}
  <h2>Написать</h2>${scriptsFor(d, 'loyalty').map((x) => scriptBlock(x.title, fillScript(x.text, d, { clientId: id })))}
  <p class="foot"><button class="link danger" data-act="del" data-col="clients" data-id="${id}" data-to="#/clients">Удалить клиента</button></p>`;
}
export function clientForm(d, id) {
  const c = byId(d.clients, id) || {};
  return html`${head(c.id ? 'Изменить клиента' : 'Новый клиент', '', c.id ? `#/client/${id}` : '#/clients')}<form data-form="client" data-id="${c.id || ''}" class="panel">
  ${field('Имя', 'name', c.name, { required: true })}${field('Телефон', 'phone', c.phone, { type: 'tel', ph: '+375' })}${field('Telegram', 'telegram', c.telegram, { ph: '@ник' })}${field('Instagram', 'instagram', c.instagram, { ph: '@ник' })}
  ${field('Откуда пришёл контакт', 'source', c.source, { ph: 'Рекомендация, Instagram' })}${field('День рождения', 'birthday', c.birthday, { type: 'date' })}
  ${field('Личная скидка, %', 'discount', c.discount, { type: 'number', mode: 'decimal', min: 0 })}<p class="hint">Оставь пустым, и скидка посчитается по числу съёмок.</p>${field('Заметки', 'note', c.note, { area: true })}<button class="btn">Сохранить</button></form>`;
}
