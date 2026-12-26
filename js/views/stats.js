// Статистика за год. Считаются прошедшие съёмки по дате съёмки, без заявок и отменённых, за вычетом долей.
import { html, head, empty } from '../ui.js';
import { alive, byId, typesOf, moneyOf, settingsOf, todayISO, plural } from '../logic.js';
import { shootCard } from './shoots.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU');
const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
const monthName = (m) => { const s = new Date(Date.UTC(2026, m - 1, 1)).toLocaleDateString('ru-RU', { month: 'long', timeZone: 'UTC' }); return s[0].toUpperCase() + s.slice(1); };
const bars = (rows, cur) => { const max = Math.max(1, ...rows.map((r) => r.sum)); return html`<div class="bars">${rows.map((r) => html`<div class="brow ${r.best ? 'best' : ''}"><span>${r.name}</span><b>${r.n ? `${cash(r.sum)} ${cur}` : '—'}</b><i class="bar"><i style="width:${(r.sum / max) * 100}%"></i></i><small>${r.n ? word(r.n) : 'съёмок нет'}</small></div>`)}</div>`; };
export function statsView(d, _, q) {
  const today = todayISO(), cur = settingsOf(d).currency, y = q.get('y') || today.slice(0, 4);
  const past = alive(d.shoots).filter((s) => !s.cancelled && s.stage !== 'lead' && s.date && s.date <= today);
  const list = past.filter((s) => s.date.startsWith(y)), years = [...new Set([...past.map((s) => s.date.slice(0, 4)), today.slice(0, 4)])].sort();
  const group = (key, rows) => rows.map((r) => { const x = list.filter((s) => key(s) === r.id); return { ...r, n: x.length, sum: x.reduce((a, s) => a + moneyOf(s).net, 0) }; });
  const last = y === today.slice(0, 4) ? Number(today.slice(5, 7)) : 12;
  const months = group((s) => Number(s.date.slice(5, 7)), Array.from({ length: last }, (_, i) => ({ id: i + 1, name: monthName(i + 1) })));
  const top = Math.max(...months.map((m) => m.sum)), best = top > 0 ? months.filter((m) => m.sum === top) : []; best.forEach((m) => { m.best = true; });
  const byType = group((s) => (byId(d.types, s.typeId) ? s.typeId : ''), [...typesOf(d).map((t) => ({ id: t.id, name: t.name })), { id: '', name: 'Вид не указан' }]).filter((r) => r.n).sort((a, b) => b.sum - a.sum);
  const people = group((s) => s.clientId, [...new Set(list.map((s) => s.clientId))].map((id) => ({ id, name: (byId(d.clients, id) || {}).name || 'Без клиента' }))).filter((r) => r.sum).sort((a, b) => b.sum - a.sum).slice(0, 10);
  const total = months.reduce((a, m) => a + m.sum, 0), priced = list.filter((s) => moneyOf(s).total > 0).length;
  const blank = list.filter((s) => s.price === '' || s.price == null).sort((a, b) => (a.date < b.date ? -1 : 1));
  return html`${head('Статистика', '', '#/today')}
  ${years.length > 1 ? html`<div class="seg">${years.map((x) => html`<a href="#/stats?y=${x}" class="${x === y ? 'on' : ''}">${x}</a>`)}</div>` : ''}
  ${list.length ? html`<div class="stats"><div><b>${cash(total)}</b><span>за ${y} год, ${cur}</span></div><div><b>${list.length}</b><span>${plural(list.length, 'съёмка', 'съёмки', 'съёмок')}</span></div><div><b>${priced ? cash(total / priced) : 0}</b><span>в среднем, ${cur}</span></div></div>
  ${best.length ? html`<section class="panel"><p class="lead">${best.length > 1 ? 'Самые прибыльные месяцы' : 'Самый прибыльный месяц'}: ${best.map((m) => m.name.toLowerCase()).join(', ')}</p><p class="sub">${cash(top)} ${cur}, ${word(best[0].n)}</p></section>` : ''}
  <h2>По месяцам</h2><section class="panel">${bars(months, cur)}</section>
  <h2>По видам</h2><section class="panel">${bars(byType, cur)}</section>
  ${people.length ? html`<h2>Кто принёс больше всего</h2><section class="panel">${bars(people, cur)}</section>` : ''}
  ${blank.length ? html`<h2>Без суммы: ${blank.length}</h2><p class="hint">Впиши цену, и эти съёмки войдут в доход.</p><div class="list">${blank.map((s) => shootCard(d, s))}</div>` : ''}
  <p class="hint">Доход считается по дате съёмки, за вычетом долей. Заявки, отменённые и будущие съёмки не входят.</p>` : empty(`За ${y} год съёмок пока нет.`)}`;
}
