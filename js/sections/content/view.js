// Контент-план: месяц, публикация, форма.
import { html, head, field, select, empty, icon, tabs } from '../../core/ui.js';
import { alive, byId, todayISO, fmtDate, addDays, formatName, stepsFor, FORMATS, STATS, CONTENT_COLOR, FORMAT_COLORS, READY, readyOf, duePill } from '../../rules/index.js';
import { chatBox } from '../../core/chat.js';
import { topRight } from '../today/view.js';
const cap = (s) => s[0].toUpperCase() + s.slice(1), n = (v) => Number(v).toLocaleString('ru-RU');
const shift = (m, k) => { const x = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + k; return `${Math.floor(x / 12)}-${String((x % 12) + 1).padStart(2, '0')}`; };
const day = (iso) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
export const MAX_STEPS = 6;
const pill = (t, today) => { const [text, cls] = duePill(t, today); return html`<span class="dpill ${cls}">${text}</span>`; };
const status = (p) => { if (p.publishedOn) return p.format === 'profile' ? 'Готово' : 'Опубликовано'; const s = p.steps || [], k = s.filter((x) => x.done).length; return !s.length ? 'В плане' : k === s.length ? 'Готово к публикации' : k ? `Готово ${k} из ${s.length}` : 'В плане'; };
export const todo = (x, today) => html`<div class="todo" style="--c:${CONTENT_COLOR}"><button class="check" data-act="content-done" data-id="${x.post.id}" data-step="${x.step ? x.step.id : ''}" aria-label="Готово: ${x.title}"></button><a href="#/post/${x.post.id}"><b>${x.title}</b><small>${[formatName(x.post.format), x.date < today ? `с ${fmtDate(x.date)}` : x.date > today ? day(x.date) : 'сегодня'].join(' · ')}</small></a><time>${x.time || ''}</time></div>`;
const ICONS = { post: 'image', reel: 'play', story: 'story', profile: 'insta' };
const badge = (p) => html`<span class="fmt" style="--c:${FORMAT_COLORS[p.format] || FORMAT_COLORS.post}">${icon(ICONS[p.format] || 'image')}${formatName(p.format)}</span>`;
const progress = (p) => { const s = p.steps || [], k = s.filter((x) => x.done).length; return s.length ? html`<span class="bar"><i style="width:${Math.round((k / s.length) * 100)}%"></i></span>` : ''; };
const stepTicks = (p, today) => (p.steps || []).map((s) => { const on = p.date ? addDays(p.date, -(Number(s.before) || 0)) : ''; return html`<div class="citem ${s.done ? 'is-done' : ''}"><label class="tick"><input type="checkbox" data-content-step="${s.id}" data-id="${p.id}" ${s.done ? 'checked' : ''}><b>${s.title}</b></label>${on ? pill({ date: on, done: s.done || p.publishedOn }, today) : ''}</div>`; });
const HUE = { idea: '#c6c8d2', plan: '#b9b1f5', doing: '#ffc766', ready: '#7ddbe0', out: '#a6dc5a' };
// view — «board» или «month», выбор помнит index.js.
export function contentView(d, q, view) {
  const today = todayISO(), all = alive(d.content), dated = all.filter((p) => p.date).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1)), next = dated.find((p) => !p.publishedOn && p.date >= today) || dated.find((p) => !p.publishedOn);
  const m = /^\d{4}-\d{2}$/.test(q.get('m') || '') ? q.get('m') : dated.some((p) => p.date.startsWith(today.slice(0, 7))) || !next ? today.slice(0, 7) : next.date.slice(0, 7);
  const list = dated.filter((p) => p.date.startsWith(m)), posts = list.filter((p) => p.format !== 'profile'), best = all.filter((p) => p.publishedOn && Number((p.stats || {}).views)).sort((a, b) => b.stats.views - a.stats.views).slice(0, 5);
  const link = (v) => `#/content?v=${v}&m=${m}`;
  return html`${head('Контент', html`${topRight()}<a class="btn small" href="#/post/new">Добавить</a>`)}
  ${next ? html`<section class="nextpost" style="--c:${FORMAT_COLORS[next.format] || FORMAT_COLORS.post}"><div><p class="sub">Ближайшая публикация</p><a href="#/post/${next.id}"><strong>${next.title}</strong></a><p class="tfoot">${badge(next)}${pill(next, today)}</p></div><div>${stepTicks(next, today)}${readyOf(next) === 'ready' || !(next.steps || []).length ? html`<button class="btn small" data-act="content-done" data-id="${next.id}" data-step="">${next.format === 'profile' ? 'Всё готово' : 'Опубликовано'}</button>` : ''}</div></section>` : ''}
  <div class="tbar cbar"><div class="calnav mnav"><a class="ib" href="#/content?m=${shift(m, -1)}" aria-label="Прошлый месяц">${icon('back')}</a><h2>${cap(fmtDate(`${m}-01`, { month: 'long', year: 'numeric' }).replace(' г.', ''))}</h2><a class="ib" href="#/content?m=${shift(m, 1)}" aria-label="Следующий месяц">${icon('next')}</a></div>${tabs([['board', 'Доска', link('board')], ['month', 'Календарь', link('month')]], view)}<span class="sub">${posts.length ? `Вышло ${posts.filter((p) => p.publishedOn).length} из ${posts.length}` : 'На этот месяц публикаций пока нет'}</span><a class="link" href="#/board/content">Задачи по контенту</a></div>
  ${view === 'month' ? monthGrid(list, m, today) : board([...list, ...all.filter((p) => !p.date)], today)}
  ${best.length ? html`<section class="panel best"><h2>Что смотрели больше всего</h2>${best.map((p, i) => html`<a class="bestrow" href="#/post/${p.id}"><em>${i + 1}</em><b>${p.title}</b>${badge(p)}<span>${n(p.stats.views)}</span></a>`)}</section>` : ''}`;
}
function board(list, today) {
  return html`<div class="board">${READY.map(([id, name]) => { const cards = list.filter((p) => readyOf(p) === id); return html`<section class="col" data-ready="${id}" style="--h:${HUE[id]}"><h2>${name}<small>${cards.length}</small></h2>${id === 'idea' ? html`<a class="quick-add" href="#/post/new?idea=1" aria-label="Добавить идею">+</a>` : ''}${cards.map((p) => {
    const step = (p.steps || []).find((s) => !s.done);
    return html`<article class="card post"><a class="whole" href="#/post/${p.id}">${badge(p)}<b>${p.title}</b></a>${id === 'out' || !step ? '' : html`<p class="sub">Дальше: ${step.title.toLowerCase()}</p>`}<p class="tfoot">${p.date ? pill({ date: p.date, time: p.time, done: id === 'out' }, today) : ''}${id === 'out' && (p.stats || {}).views ? html`<span>${n(p.stats.views)} просмотров</span>` : ''}</p>${id === 'out' ? '' : progress(p)}</article>`; })}</section>`; })}</div>`;
}
function monthGrid(list, m, today) {
  const first = `${m}-01`, start = addDays(first, -((new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7)), days = []; for (let x = start; x < `${shift(m, 1)}-01` || days.length % 7; x = addDays(x, 1)) days.push(x);
  return html`<div class="cgrid">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((x) => html`<span class="wd">${x}</span>`)}${days.map((x) => html`<div class="cday ${x.startsWith(m) ? '' : 'out'} ${x === today ? 'now' : ''}"><a class="num" href="#/post/new?date=${x}" aria-label="Добавить публикацию на ${fmtDate(x)}">${Number(x.slice(8))}</a>${list.filter((p) => p.date === x).map((p) => html`<a class="cpost ${p.publishedOn ? 'is-done' : ''}" href="#/post/${p.id}" style="--c:${FORMAT_COLORS[p.format] || FORMAT_COLORS.post}" aria-label="${formatName(p.format)}: ${p.title}">${icon(ICONS[p.format] || 'image')}<b>${p.title}</b></a>`)}</div>`)}</div>
  <p class="formats">${FORMATS.map(([k]) => badge({ format: k }))}</p>`;
}
// Публикация: слева сценарий и текст, справа подготовка. На телефоне подготовка сверху.
export function postView(d, id) {
  const p = byId(d.content, id); if (!p) return html`${head('Публикация', '', '#/content')}${empty('Публикация не найдена.')}`;
  const today = todayISO(), out = !!p.publishedOn, look = p.format === 'profile', st = p.stats || {}, part = (name, text, copy) => (text ? html`<section class="panel"><div class="row"><h2>${name}</h2>${copy ? html`<button class="btn small" data-act="content-copy" data-id="${id}">Скопировать</button>` : ''}</div><p class="msg">${text}</p></section>` : '');
  const main = [part(look ? 'Что сделать' : 'Текст', p.text, true), part('Сценарий', p.script), part('Кадры', p.shots), part('Обложка', p.cover)].filter(Boolean);
  return html`${head(p.title, html`<a class="link" href="#/post/${id}/edit">Изменить</a>`, p.date ? `#/content?m=${p.date.slice(0, 7)}` : '#/content')}
  <div class="pcard"><aside><section class="panel" style="--c:${FORMAT_COLORS[p.format] || FORMAT_COLORS.post}"><p class="tfoot">${badge(p)}${pill({ date: p.date, time: p.time, done: out }, today)}</p><p class="date">${p.date ? fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Идея без даты'}</p>
    <h2>${status(p)}</h2>${progress(p)}${stepTicks(p, today)}<button class="btn ${out ? 'ghost' : ''}" data-act="content-done" data-id="${id}" data-step="">${out ? `${look ? 'Готово' : 'Опубликовано'} ${fmtDate(p.publishedOn)}. Вернуть в план` : look ? 'Всё готово' : 'Опубликовано'}</button></section>
  ${out && !look ? html`<form data-form="content-stats" data-id="${id}" class="panel"><h2>Результат</h2><p class="hint">Цифры из статистики Instagram. Лучше вписать через неделю после выхода.</p><div class="two">${STATS.map(([k, name]) => field(name, k, st[k], { type: 'number', mode: 'numeric', min: 0 }))}</div><button class="btn small">Сохранить</button></form>` : ''}</aside>
  <div class="pmain">${main.length ? main : empty('Текста и сценария пока нет.', html`<a class="btn small" href="#/post/${id}/edit">Написать</a>`)}${chatBox(`content:${id}/`, p.comments, (x) => ((p.steps || []).find((s) => s.id === x.step) || {}).title)}</div></div>`;
}
export function postForm(d, id, q) {
  const p = byId(d.content, id) || { format: 'post', date: q.get('date') || '' }, steps = p.id ? p.steps || [] : stepsFor(p.format);
  return html`${head(p.id ? 'Изменить публикацию' : 'Новая публикация', '', p.id ? `#/post/${id}` : '#/content')}<form data-form="content" data-id="${p.id || ''}" class="panel">${field('Тема', 'title', p.title, { required: true })}${select('Что это', 'format', p.format, FORMATS)}
  <div class="two">${field('Дата публикации', 'date', p.date, { type: 'date' })}${field('Время', 'time', p.time, { type: 'time' })}</div><p class="hint">Без даты публикация останется в идеях.</p>
  ${field('Сценарий', 'script', p.script, { area: true, rows: 5 })}${field('Кадры', 'shots', p.shots, { area: true, rows: 3, ph: 'Какие фото или видео нужны' })}${field('Обложка', 'cover', p.cover)}${field('Текст', 'text', p.text, { area: true, rows: 9 })}
  <h3>Подготовка</h3><p class="hint">Что сделать и за сколько дней до публикации. Лишнее оставь пустым.</p>${Array.from({ length: Math.max(MAX_STEPS, steps.length) }, (_, i) => { const s = steps[i] || {}; return html`<div class="prep"><input type="hidden" name="sid${i}" value="${s.id || ''}"><input name="stitle${i}" value="${s.title || ''}" aria-label="Шаг ${i + 1}" placeholder="Шаг ${i + 1}"><input name="sbefore${i}" type="number" min="0" value="${s.before ?? ''}" aria-label="За сколько дней" placeholder="дней"></div>`; })}
  <button class="btn">Сохранить</button></form>${p.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="content" data-id="${id}" data-to="#/content">Удалить</button></p>` : ''}`;
}
