import { html, head, field, empty, contacts } from '../ui.js';
import { alive, byId, loyaltyOf, moneyOf, settingsOf, fmtDate, plural, scriptsFor, fillScript } from '../logic.js';
import { shootCard, scriptBlock } from './shoots.js';
import { topRight } from './today.js';
const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
export function clientsView(d) {
  const list = alive(d.clients).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return html`${head('Клиенты', topRight())}
  ${list.length ? html`<input type="search" data-filter placeholder="Имя, телефон или ник" aria-label="Поиск клиента">` : ''}
  <div class="list">${list.map((c) => { const l = loyaltyOf(d, c.id); return html`<a class="card" href="#/client/${c.id}" data-find="${[c.name, c.phone, c.telegram, c.instagram].join(' ').toLowerCase()}"><b>${c.name}</b>${l.percent ? html`<span class="pct">−${l.percent}%</span>` : ''}<span class="sub">${l.count ? word(l.count) : 'Съёмок ещё не было'}</span></a>`; })}</div>
  ${list.length ? '' : empty('Клиенты появятся здесь сами, когда создашь съёмку.')}<a class="btn ghost" href="#/client/new">Добавить клиента</a>`;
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
