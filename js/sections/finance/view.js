import { html, head, select, empty } from '../../core/ui.js';
import { clientName } from '../../core/people.js';
import { typesOf, byId, settingsOf, todayISO, plural, incomeOf, summary, groupBy, CERT_TYPE, fmtDate, shootNote, SHOOT_COLOR, expensesOf, expenseSum } from '../../rules/index.js';
import { topRight } from '../today/view.js';
import { expensePanel } from '../expenses/index.js';
import { shootCard } from '../shoots/view.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU'), word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
const MONTHS = Array.from({ length: 12 }, (_, i) => { const s = new Date(Date.UTC(2026, i, 1)).toLocaleDateString('ru-RU', { month: 'long', timeZone: 'UTC' }); return s[0].toUpperCase() + s.slice(1); });
const pad = (n) => String(n).padStart(2, '0');
const bars = (rows, cur) => { const max = Math.max(1, ...rows.map((r) => r.sum)); return html`<div class="bars">${rows.map((r) => html`<div class="brow ${r.best ? 'best' : ''} ${r.on ? 'on' : ''}">${r.href ? html`<a class="whole" href="${r.href}" data-act="fin-open">${r.name}</a>` : html`<span>${r.name}</span>`}<b>${r.count || r.sum ? `${cash(r.sum)} ${cur}` : '—'}</b><i class="bar"><i style="width:${(Math.max(0, r.sum) / max) * 100}%"></i></i><small>${r.count ? word(r.count) : r.sum ? 'сертификаты' : 'съёмок нет'}</small></div>`)}</div>`; };
// Список под цифрами: дата, клиент, вид, пометка, сумма. Открывается по месяцу или виду.
function shootsOf(d, list, title, close, withYear, cur) {
  const day = (iso) => fmtDate(iso, { day: 'numeric', month: 'short' }), rows = [...list].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), n = rows.filter((x) => x.shoot).length, sold = rows.length - n;
  return html`<section class="panel" id="fin-list"><div class="row"><h2>${title}</h2><a class="link" href="${close}">Закрыть</a></div><p class="sub">${[n && word(n), sold && `продано сертификатов: ${sold}`].filter(Boolean).join(', ')}</p>
  ${rows.map(({ shoot: s, cert: c, date, sum }) => { const blank = s && (s.price === '' || s.price == null), gift = s && (s.payments || []).some((p) => p.certId);
    return html`<a class="line" href="${s ? `#/shoot/${s.id}` : `#/cert/${c.id}`}" style="--c:${s ? SHOOT_COLOR : '#a4a6d4'}"><time>${day(date)}${withYear ? html`<small>${date.slice(0, 4)}</small>` : ''}</time><span><b>${clientName(d, s ? s.clientId : c.buyerId) || (s ? 'Без клиента' : 'Покупатель не указан')}</b><small class="kindline"><i></i>${s ? [(byId(d.types, s.typeId) || { name: 'Вид не указан' }).name, shootNote(s), s.place].filter(Boolean).join(' · ') : 'Продажа сертификата'}</small></span><em>${blank ? 'без суммы' : gift && !sum ? 'сертификат' : `${cash(sum)} ${cur}`}</em></a>`; })}</section>`;
}
export function financeView(d, _, q) {
  const today = todayISO(), cur = settingsOf(d).currency, all = incomeOf(d, today), years = [...new Set([today.slice(0, 4), ...all.map((x) => x.date.slice(0, 4)), ...expensesOf(d).map((x) => x.date.slice(0, 4))])].sort().reverse();
  const y = q.get('y') || years[0], m = y === 'all' ? '' : q.get('m') || '', type = q.get('type') || '';
  const typeKey = (x) => (x.typeId === CERT_TYPE || byId(d.types, x.typeId) ? x.typeId : ''), typeName = (id) => (id === CERT_TYPE ? 'Продажа сертификатов' : (byId(d.types, id) || { name: 'Вид не указан' }).name);
  const inType = all.filter((x) => !type || typeKey(x) === type), inYear = (l) => (y === 'all' ? l : l.filter((x) => x.date.startsWith(y))), inPeriod = (l) => inYear(l).filter((x) => !m || x.date.slice(5, 7) === m);
  const list = inPeriod(inType), s = summary(list), url = (o) => `#/finance?${new URLSearchParams({ y, m, type, ...o })}`;
  const keys = y === 'all' ? [...years].reverse() : Array.from({ length: y === today.slice(0, 4) ? Number(today.slice(5, 7)) : 12 }, (_, i) => pad(i + 1));
  const time = keys.map((k) => { const l = inYear(inType).filter((x) => (y === 'all' ? x.date.slice(0, 4) : x.date.slice(5, 7)) === k); return { ...summary(l), name: y === 'all' ? k : MONTHS[k - 1], on: m === k, href: url(y === 'all' ? { y: k, m: '' } : { m: m === k ? '' : k }) }; });
  const top = Math.max(...time.map((r) => r.sum)), best = top > 0 ? time.filter((r) => r.sum === top) : []; best.forEach((r) => { r.best = true; });
  const types = groupBy(inPeriod(all), typeKey).sort((a, b) => b.sum - a.sum), people = groupBy(list, (x) => x.clientId || '').filter((r) => r.sum > 0).sort((a, b) => b.sum - a.sum).slice(0, 10).map((r) => ({ ...r, name: clientName(d, r.id) || 'Без клиента', href: r.id ? `#/client/${r.id}` : '' }));
  const blank = list.filter((x) => x.shoot && (x.shoot.price === '' || x.shoot.price == null)).map((x) => x.shoot).sort((a, b) => (a.date < b.date ? -1 : 1)), monthsN = time.filter((r) => r.sum > 0).length;
  const period = y === 'all' ? 'за всё время' : m ? `${MONTHS[m - 1].toLowerCase()} ${y}` : `${y} год`;
  const spent = expensesOf(d).filter((x) => y === 'all' || x.date.startsWith(m ? `${y}-${m}` : y)), out = expenseSum(spent);
  return html`${head('Финансы', html`${topRight()}<a class="btn small" href="#/expense/new">Расход</a>`)}
  <form data-form="finance" class="panel filter"><div class="cols">${select('Год', 'y', y, [['all', 'Всё время'], ...years.map((x) => [x, x])])}${y === 'all' ? '' : select('Месяц', 'm', m, [['', 'Весь год'], ...MONTHS.map((n, i) => [pad(i + 1), n])])}${select('Вид съёмки', 'type', type, [['', 'Все виды'], ...typesOf(d).map((t) => [t.id, t.name]), [CERT_TYPE, 'Продажа сертификатов']])}</div></form>
  <div class="stats wide"><div class="hero"><b>${cash(s.sum)} ${cur}</b><span>заработано, ${period}</span></div>${out && !type ? html`<div><b>${cash(out)}</b><span>расходы</span></div><div><b>${cash(s.sum - out)}</b><span>осталось после расходов</span></div>` : ''}<div><b>${s.count}</b><span>${plural(s.count, 'съёмка', 'съёмки', 'съёмок')}</span></div><div><b>${cash(s.avg)}</b><span>в среднем за съёмку</span></div><div><b>${cash(s.perDay)}</b><span>в среднем за рабочий день</span></div><div><b>${s.perHour ? cash(s.perHour) : '—'}</b><span>${s.perHour ? `за час, по ${s.timed} из ${s.count}` : 'за час: часы не указаны'}</span></div>${m ? '' : html`<div><b>${cash(monthsN && y !== 'all' ? s.sum / monthsN : s.sum / Math.max(1, new Set(list.map((x) => x.date.slice(0, 7))).size))}</b><span>в среднем за месяц</span></div>`}</div>
  ${list.length ? '' : empty('За этот период съёмок нет.')}
  ${(m || type) && list.length ? shootsOf(d, list, `${type ? typeName(type) : 'Все съёмки'}, ${period}`, url({ m: '', type: '' }), y === 'all', cur) : html`<p class="hint">Нажми на месяц или вид съёмки, чтобы увидеть список съёмок.</p>`}
  <div class="fcols"><div><h2>По видам съёмок</h2><section class="panel scrollx"><table class="table"><thead><tr><th>Вид</th><th class="n">Съёмок</th><th class="n">Заработано</th><th class="n">За съёмку</th><th class="n">За день</th><th class="n">За час</th></tr></thead><tbody>${types.map((r) => html`<tr class="${r.id === type && type ? 'sel' : ''}"><td><a class="whole" href="${url({ type: r.id === type ? '' : r.id })}" data-act="fin-open">${typeName(r.id)}</a></td><td class="n">${r.count || '—'}</td><td class="n"><b>${cash(r.sum)}</b></td><td class="n">${r.avg ? cash(r.avg) : '—'}</td><td class="n">${r.perDay ? cash(r.perDay) : '—'}</td><td class="n">${r.perHour ? cash(r.perHour) : '—'}</td></tr>`)}</tbody></table></section></div>
  <div class="ftime"><h2>${y === 'all' ? 'По годам' : 'По месяцам'}</h2><section class="panel">${best.length === 1 ? html`<p class="lead">${y === 'all' ? 'Самый прибыльный год' : 'Самый прибыльный месяц'}: ${best[0].name.toLowerCase()}</p>` : ''}${bars(time, cur)}</section></div>
  ${people.length ? html`<div><h2>Кто принёс больше всего</h2><section class="panel">${bars(people, cur)}</section></div>` : ''}</div>
  ${blank.length ? html`<details class="panel"><summary>Съёмки без суммы: ${blank.length}</summary><p class="hint">Впиши цену, и они войдут в доход.</p><div class="list">${blank.map((x) => shootCard(d, x))}</div></details>` : ''}
  ${type ? '' : expensePanel(d, spent, period, cur)}
  <p class="hint">Доход считается по дате съёмки, за вычетом долей. Сертификаты входят в день продажи. Заявки, отменённые и будущие съёмки не учитываются. Средние считаются по съёмкам с ценой.</p>`;
}
