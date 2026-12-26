// Календарь: месяц, неделя, день, год. Адрес: #/calendar?v=вид&d=дата&f=фильтр.
import { html, head, icon, empty, isWide, tabs } from '../../core/ui.js';
import { alive, todayISO, fmtDate, addDays, atLeast, plural, eventsOf, busy, lanes, FILTERS, KINDS, kindColor, SHOOT_COLOR, CONTENT_COLOR } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const pad = (n) => String(n).padStart(2, '0'), WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const weekday = (iso) => (new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7;
const monthShift = (iso, n) => { const k = Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1 + n; return `${Math.floor(k / 12)}-${pad((k % 12) + 1)}-01`; };
const monthEnd = (iso) => addDays(monthShift(iso, 1), -1);
const cap = (s) => s[0].toUpperCase() + s.slice(1), hhmm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`, hoursText = (h) => `${String(h).replace('.', ',')} ч`;
export const HOUR = 48; // высота часа в сетке, как --hour в sections.css
const chip = (e) => html`<a class="ev ${e.shoot ? 'solid' : ''} ${e.done ? 'off' : ''}" style="--c:${e.color}" href="${e.href}" title="${[e.time, e.title, e.sub].filter(Boolean).join(' · ')}"><b>${e.title}</b>${e.time ? html`<time>${e.time}</time>` : ''}</a>`;
export function calendarView(d, _, q) {
  const today = todayISO(), wide = isWide(), v = ['week', 'day', 'year'].includes(q.get('v')) ? q.get('v') : 'month', f = q.get('f') || 'all', picked = q.get('d') || '', day = picked || today;
  const url = (o) => `#/calendar?${new URLSearchParams({ v, d: day, f, ...o })}`;
  const span = wide ? 7 : 3, start = v === 'week' ? (wide ? addDays(day, -weekday(day)) : day) : day;
  const prev = { month: monthShift(day, -1), year: `${Number(day.slice(0, 4)) - 1}-01-01`, week: addDays(start, -span), day: addDays(day, -1) }[v], next = { month: monthShift(day, 1), year: `${Number(day.slice(0, 4)) + 1}-01-01`, week: addDays(start, span), day: addDays(day, 1) }[v];
  const title = { month: () => cap(fmtDate(day, { month: 'long', year: 'numeric' }).replace(' г.', '')), year: () => day.slice(0, 4), day: () => cap(fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' })), week: () => `${fmtDate(start, { day: 'numeric', month: 'short' })} – ${fmtDate(addDays(start, span - 1), { day: 'numeric', month: 'short', year: 'numeric' }).replace(' г.', '')}` }[v]();
  const here = { month: day.slice(0, 7) === today.slice(0, 7), year: day.slice(0, 4) === today.slice(0, 4), day: day === today, week: today >= start && today <= addDays(start, span - 1) }[v];
  const inMonth = alive(d.shoots).filter((s) => !s.cancelled && (s.date || '').startsWith(day.slice(0, v === 'year' ? 4 : 7))), done = inMonth.filter((s) => atLeast(s, 'shot')).length;
  const body = { month: monthGrid, week: timeGrid, day: timeGrid, year: yearGrid }[v];
  return html`${head('Календарь', topRight())}
  <div class="stats"><div><b>${inMonth.length - done}</b><span>осталось отснять</span></div><div><b>${done}</b><span>снято</span></div><div><b>${inMonth.length}</b><span>${v === 'year' ? 'съёмок в году' : 'съёмок в месяце'}</span></div></div>
  <div class="calbar"><div class="calnav"><a class="ib" href="${url({ d: prev })}" aria-label="Назад">${icon('back')}</a><h2>${title}</h2><a class="ib" href="${url({ d: next })}" aria-label="Вперёд">${icon('next')}</a><button class="chip ${here ? '' : 'on'}" data-act="cal-today" data-to="${url({ d: today })}">Сегодня</button></div>
    ${tabs([['day', 'День'], ['week', wide ? 'Неделя' : '3 дня'], ['month', 'Месяц'], ['year', 'Год']].map(([k, t]) => [k, t, url({ v: k })]), v)}
    ${v === 'year' ? '' : tabs(FILTERS.map(([k, t]) => [k, t, url({ f: k })]), f)}</div>
  ${body({ d, today, wide, v, f, day, picked, url, start: v === 'week' ? start : day, span: v === 'week' ? span : 1 })}
  <details class="legend"><summary>Подсказка по цветам</summary><p><span><i style="background:${SHOOT_COLOR}"></i>Съёмка</span>${KINDS.map(([k, n]) => html`<span><i class="soft" style="--c:${kindColor(d, k)}"></i>${n}</span>`)}<span><i class="soft" style="--c:${CONTENT_COLOR}"></i>Контент</span></p><p class="hint">Съёмки закрашены целиком, у дел цветная полоска слева. Цвета дел меняются в <a class="link" href="#/settings/types">настройках</a>.</p></details>`;
}
function monthGrid({ d, today, wide, f, day, picked, url }) {
  const first = day.slice(0, 7) + '-01', from = addDays(first, -weekday(first)), last = monthEnd(first), weeks = Math.ceil((weekday(first) + Number(last.slice(8))) / 7), all = eventsOf(d, from, addDays(from, weeks * 7 - 1), f), on = (iso) => all.filter((e) => e.date === iso);
  const sel = !wide && (picked || (day.startsWith(today.slice(0, 7)) ? today : '')), list = sel ? on(sel) : all.filter((e) => e.date.startsWith(first.slice(0, 7)));
  return html`<div class="month" style="--weeks:${weeks}">${WD.map((x) => html`<span class="wd">${x}</span>`)}${Array.from({ length: weeks * 7 }, (_, i) => { const iso = addDays(from, i), ev = on(iso);
    return html`<div class="cell ${iso.slice(0, 7) === first.slice(0, 7) ? '' : 'out'} ${iso === today ? 'now' : ''} ${iso === sel ? 'sel' : ''}"><a class="num" href="${url(wide ? { v: 'day', d: iso } : { d: iso })}" aria-label="${fmtDate(iso)}, событий: ${ev.length}">${Number(iso.slice(8))}</a>
    ${wide ? html`${ev.slice(0, ev.length > 3 ? 2 : 3).map(chip)}${ev.length > 3 ? html`<a class="rest" href="${url({ v: 'day', d: iso })}">ещё ${ev.length - 2}</a>` : ''}<a class="plus" href="#/task/new?date=${iso}" aria-label="Добавить на ${fmtDate(iso)}">+</a>` : html`<i class="dots">${ev.slice(0, 4).map((e) => html`<u style="background:${e.color}"></u>`)}</i>`}</div>`; })}</div>
  ${wide ? '' : html`<div class="row"><h2>${sel ? cap(fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })) : 'В этом месяце'}</h2>${sel ? html`<a class="link" href="${url({ v: 'day', d: sel })}">По часам</a>` : ''}</div><div class="agenda">${list.map((e) => html`<a class="card" style="--c:${e.color}" href="${e.href}"><time>${e.time || (sel ? 'Весь день' : '')}${sel ? '' : html` ${fmtDate(e.date, { day: 'numeric', month: 'short' })}`}</time><b class="${e.done ? 'off' : ''}">${e.title}</b><span class="sub">${e.sub}</span></a>`)}</div>${list.length ? '' : empty(sel ? 'День свободен.' : 'В этом месяце пока ничего.')}
  ${sel ? html`<div class="two"><a class="btn ghost" href="#/task/new?date=${sel}">Дело</a><a class="btn" href="#/shoot/new?date=${sel}">Съёмка</a></div>` : ''}`}`;
}
function timeGrid({ d, today, f, start, span, url }) {
  const days = Array.from({ length: span }, (_, i) => addDays(start, i)), all = eventsOf(d, start, days.at(-1), f), now = new Date(), total = busy(all), loose = all.filter((e) => e.start !== null && !e.known).length;
  return html`<p class="busy">${total.length ? html`Занято: ${total.map(([n, h], i) => html`${i ? ' · ' : ''}<b>${n.toLowerCase()} ${hoursText(h)}</b>`)}` : `${all.length} ${plural(all.length, 'событие', 'события', 'событий')}`}${loose ? html` <span class="sub">у ${loose} ${plural(loose, 'события', 'событий', 'событий')} длительность не указана</span>` : ''}</p>
  <div class="week" style="--n:${span}"><div class="whead"><span></span>${days.map((x) => { const h = busy(all.filter((e) => e.date === x)).reduce((a, [, v]) => a + v, 0); return html`<a href="${url({ v: 'day', d: x })}" class="${x === today ? 'now' : ''}">${WD[weekday(x)]} <b>${Number(x.slice(8))}</b>${h ? html`<small>${hoursText(Math.round(h * 10) / 10)}</small>` : ''}</a>`; })}</div>
  ${all.some((e) => e.start === null) ? html`<div class="wall"><span>Без времени</span>${days.map((x) => html`<div>${all.filter((e) => e.date === x && e.start === null).map(chip)}</div>`)}</div>` : ''}
  <div class="wscroll" data-scroll><div class="wbody"><div class="hours">${Array.from({ length: 24 }, (_, h) => html`<span>${h ? pad(h) + ':00' : ''}</span>`)}</div>${days.map((x) => html`<div class="wcol" data-act="slot" data-date="${x}">${x === today ? html`<i class="nowline" style="top:${((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR}px"></i>` : ''}
    ${lanes(all.filter((e) => e.date === x)).map((e) => html`<a class="ev block ${e.shoot ? 'solid' : ''} ${e.done ? 'off' : ''}" href="${e.href}" style="--c:${e.color};top:${(e.start / 60) * HOUR}px;height:${((e.end - e.start) / 60) * HOUR - 2}px;left:${(e.col / e.cols) * 100}%;width:calc(${100 / e.cols}% - 3px)"><b>${e.title}</b><time>${e.time}${e.known ? '–' + hhmm(e.end) : ''}</time>${e.sub ? html`<span>${e.sub}</span>` : ''}</a>`)}</div>`)}</div></div></div>
  <p class="hint">Нажми на свободное время, чтобы добавить съёмку или дело.</p>`;
}
function yearGrid({ d, today, day, url }) {
  const y = day.slice(0, 4), all = eventsOf(d, `${y}-01-01`, `${y}-12-31`, 'shoots');
  return html`<div class="year">${Array.from({ length: 12 }, (_, m) => { const first = `${y}-${pad(m + 1)}-01`, n = all.filter((e) => e.date.startsWith(first.slice(0, 7))).length;
    return html`<a class="card" href="${url({ v: 'month', d: first })}"><span class="row"><b>${cap(fmtDate(first, { month: 'long' }))}</b><small>${n || ''}</small></span><span class="mini">${Array.from({ length: weekday(first) }, () => html`<i></i>`)}${Array.from({ length: Number(monthEnd(first).slice(8)) }, (_, i) => { const iso = `${first.slice(0, 8)}${pad(i + 1)}`, e = all.find((x) => x.date === iso); return html`<i class="${iso === today ? 'now' : ''} ${e ? 'has' : ''}" style="--c:${e ? e.color : ''}">${i + 1}</i>`; })}</span></a>`; })}</div>`;
}
