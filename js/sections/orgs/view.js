// Организации: список с ритмом съёмок и блок внутри карточки клиента.
import { html, head, tabs, empty } from '../../core/ui.js';
import { alive, byId, todayISO, fmtDate, settingsOf, plural, moneyOf, rhythmOf, orgCandidates, clientKind, ORG_STATES, stageOf } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU'), short = (iso) => (iso ? iso.split('-').reverse().join('.') : '—'), days = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
const total = (n, sum, cur) => (n ? `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}, ${cash(sum)} ${cur}` : 'съёмок не было');
export function clientTabs(d, now) {
  const all = alive(d.clients), n = (f) => all.filter(f).length;
  return tabs([['all', 'Все клиенты', '#/clients', all.length], ['person', 'Клиенты', '#/clients?k=person', n((c) => clientKind(c) === 'person')], ['pair', 'Пары', '#/clients?k=pair', n((c) => clientKind(c) === 'pair')], ['orgs', 'Организации', '#/orgs', n((c) => clientKind(c) === 'org')]], now);
}
export function orgsView(d) {
  const today = todayISO(), cur = settingsOf(d).currency, order = { late: 0, wrote: 1, planned: 2, ok: 3, none: 4, sleep: 5 };
  const list = alive(d.clients).filter((c) => clientKind(c) === 'org').map((c) => ({ c, r: rhythmOf(d, c, today) })).sort((a, b) => order[a.r.state] - order[b.r.state] || b.r.sum - a.r.sum), more = orgCandidates(d), no = orgCandidates(d, true);
  return html`${head('Клиенты', html`${topRight()}<a class="btn small" href="#/client/new?kind=org">Добавить</a>`)}${clientTabs(d, 'orgs')}
  <div class="cards">${list.map(({ c, r }) => html`<a class="bigcard" href="#/client/${c.id}" style="--c:${{ late: '#a8324a', planned: '#3f8a6d', ok: '#3f8a6d' }[r.state] || '#a4a6d4'}"><span class="row"><b>${c.name}</b><em>${ORG_STATES[r.state]}</em></span>${(c.people || []).length ? html`<span class="sub">${c.people.map((p) => p.name).join(', ')}</span>` : ''}
    <dl><div><dt>Обычно</dt><dd>${r.every ? `раз в ${days(r.every)}` : 'мало съёмок'}</dd></div><div><dt>Последняя</dt><dd>${short(r.last)}</dd></div>${r.next ? html`<div><dt>Следующая</dt><dd>${short(r.next)}</dd></div>` : ''}</dl><dl><div><dt>В этом году</dt><dd>${total(r.yearCount, r.yearSum, cur)}</dd></div><div><dt>За всё время</dt><dd>${total(r.count, r.sum, cur)}</dd></div></dl></a>`)}</div>
  ${list.length ? '' : empty('Организаций пока нет. Отметь постоянных заказчиков ниже или добавь новую.')}
  ${more.length ? html`<section class="panel"><h2>Похоже на постоянных заказчиков</h2><p class="hint">У них три съёмки или больше. Отметь тех, кто организация.</p><div class="rowgrid orgpick">${more.map(({ c, n }) => html`<p class="row"><a class="link" href="#/client/${c.id}">${c.name}, ${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}</a><span class="chips"><button class="chip" data-act="org-make" data-id="${c.id}">Организация</button><button class="chip" data-act="org-no" data-id="${c.id}">Нет</button></span></p>`)}</div></section>` : ''}
  ${no.length ? html`<details class="panel"><summary>Где нажато «Нет»: ${no.length}</summary><div class="rowgrid orgpick">${no.map(({ c, n }) => html`<p class="row"><a class="link" href="#/client/${c.id}">${c.name}, ${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}</a><span class="chips"><button class="chip" data-act="org-make" data-id="${c.id}">Организация</button></span></p>`)}</div></details>` : ''}`;
}
export function orgBlock(d, c) {
  const today = todayISO(), cur = settingsOf(d).currency, r = rhythmOf(d, c, today), shoots = alive(d.shoots).filter((s) => s.clientId === c.id && !s.cancelled).sort((a, b) => ((a.date || '9999') < (b.date || '9999') ? 1 : -1)), years = new Map();
  for (const s of shoots) { const y = s.date ? s.date.slice(0, 4) : 'Без даты'; years.set(y, [...(years.get(y) || []), s]); }
  return html`<section class="panel"><div class="row"><h2>${ORG_STATES[r.state]}</h2>${r.state === 'late' ? html`<button class="chip" data-act="org-wrote" data-id="${c.id}">Сообщение отправлено</button>` : ''}</div>
    <dl><div><dt>Обычно снимаете</dt><dd>${r.every ? `раз в ${days(r.every)}` : 'пока мало съёмок'}</dd></div><div><dt>Последняя</dt><dd>${short(r.last)}${r.since ? `, ${days(r.since)} назад` : ''}</dd></div><div><dt>Следующая</dt><dd>${short(r.next)}</dd></div><div><dt>В этом году</dt><dd>${total(r.yearCount, r.yearSum, cur)}</dd></div><div><dt>За всё время</dt><dd>${total(r.count, r.sum, cur)}</dd></div></dl>${c.terms ? html`<h3>Условия</h3><p class="msg">${c.terms}</p>` : ''}</section>
  <a class="btn" href="#/shoot/new?client=${c.id}">Новая съёмка</a>
  ${[...years].map(([y, l], i) => html`<details class="panel" ${i ? '' : 'open'}><summary>${y}: ${l.length} ${plural(l.length, 'съёмка', 'съёмки', 'съёмок')}, ${cash(l.reduce((a, s) => a + moneyOf(s).net, 0))} ${cur}</summary>${l.map((s) => html`<a class="line" href="#/shoot/${s.id}"><time>${s.date ? fmtDate(s.date, { day: 'numeric', month: 'short' }) : '—'}<small>${s.time || ''}</small></time><span><b>${[(byId(d.types, s.typeId) || {}).name || 'Съёмка', s.place].filter(Boolean).join(', ')}</b><small>${[s.who, s.about, (s.comments || []).map((x) => x.text).join(' ')].filter(Boolean).join(' · ')}</small></span><em>${s.price === '' || s.price == null ? stageOf(s).name : `${moneyOf(s).total} ${cur}`}</em></a>`)}</details>`)}`;
}
