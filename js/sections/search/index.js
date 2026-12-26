// Общий поиск по всей «Студии». Правила — в rules/search.js. Запрос живёт до закрытия приложения, чтобы можно было вернуться к списку.
import * as store from '../../core/store.js';
import { $, html, head, empty } from '../../core/ui.js';
import { searchAll, byId, fmtDate, typesOf } from '../../rules/index.js';
let text = ''; const open = new Set(), FEW = 6;
const day = (iso) => (iso ? fmtDate(iso, { day: 'numeric', month: 'short', year: 'numeric' }).replace(' г.', '') : ''), cut = (v) => { const s = (v || '').replace(/\s+/g, ' ').trim(); return s.length > 90 ? s.slice(0, 88) + '…' : s; };
function results(d) {
  const r = searchAll(d, text); if (!r) return html`<p class="hint">Ищет по клиентам, съёмкам, делам, сертификатам, отзывам и контенту. Можно ввести имя, телефон, ник, место или дату, например 14.11.2026.</p>`;
  const name = (id) => (byId(d.clients, id) || {}).name || 'Без клиента', type = (id) => (typesOf(d).find((t) => t.id === id) || {}).name;
  const GROUPS = [
    ['clients', 'Клиенты', (c) => [`#/client/${c.id}`, c.name, [(c.people || []).map((p) => p.name).join(', '), c.phone, c.instagram].filter(Boolean).join(' · ')]],
    ['shoots', 'Съёмки', (s) => [`#/shoot/${s.id}`, name(s.clientId), [day(s.date) || 'Без даты', type(s.typeId), s.place, cut(s.about), s.cancelled && 'отменена'].filter(Boolean).join(' · ')]],
    ['tasks', 'Дела', (t) => [`#/task/${t.id}`, t.title, [day(t.date), t.clientId && name(t.clientId), t.done && 'готово'].filter(Boolean).join(' · ')]],
    ['certs', 'Сертификаты', (c) => [`#/cert/${c.id}`, name(c.buyerId), [day(c.soldOn), c.recipient && `для: ${c.recipient}`].filter(Boolean).join(' · ')]],
    ['reviews', 'Отзывы', (x) => [`#/review/${x.id}`, x.name, cut(x.text)]],
    ['content', 'Контент', (x) => [`#/post/${x.id}`, x.title, day(x.date)]],
  ].filter(([k]) => r[k].length);
  return GROUPS.length ? html`<div class="cols3">${GROUPS.map(([k, title, row]) => html`<section class="panel found"><h2>${title} <small>${r[k].length}</small></h2>${(open.has(k) ? r[k] : r[k].slice(0, FEW)).map((x) => { const [href, b, sub] = row(x); return html`<a href="${href}"><b>${b}</b>${sub ? html`<small>${sub}</small>` : ''}</a>`; })}${r[k].length > FEW && !open.has(k) ? html`<button class="link" data-act="find-more" data-k="${k}">Показать все</button>` : ''}</section>`)}</div>` : empty('Ничего не нашлось. Попробуй короче, например только имя.');
}
const draw = () => { $('#found').innerHTML = results(store.data); };
export default {
  routes: { search: (d) => html`${head('Поиск')}<input type="search" data-search value="${text}" placeholder="Имя, телефон, место, дата" aria-label="Поиск по всей студии" autocomplete="off"><div id="found">${results(d)}</div>` },
  input(e) { if ('search' in e.target.dataset) { text = e.target.value; open.clear(); draw(); } },
  actions: { 'find-more'(b) { open.add(b.dataset.k); draw(); } },
  ready() { const i = $('[data-search]'); if (i && !text) i.focus(); },
};
