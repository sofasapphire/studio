// Контент-план: месяц, публикация, форма.
import { html, head, field, select, empty, icon } from '../../core/ui.js';
import { alive, byId, todayISO, fmtDate, addDays, contentItems, formatName, stepsFor, FORMATS, STATS, CONTENT_COLOR } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const cap = (s) => s[0].toUpperCase() + s.slice(1), n = (v) => Number(v).toLocaleString('ru-RU');
const shift = (m, k) => { const x = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + k; return `${Math.floor(x / 12)}-${String((x % 12) + 1).padStart(2, '0')}`; };
const day = (iso) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
export const MAX_STEPS = 6;
const status = (p) => { if (p.publishedOn) return p.format === 'profile' ? 'Готово' : 'Опубликовано'; const s = p.steps || [], k = s.filter((x) => x.done).length; return !s.length ? 'В плане' : k === s.length ? 'Готово к публикации' : k ? `Готово ${k} из ${s.length}` : 'В плане'; };
export const todo = (x, today) => html`<div class="todo" style="--c:${CONTENT_COLOR}"><button class="check" data-act="content-done" data-id="${x.post.id}" data-step="${x.step ? x.step.id : ''}" aria-label="Готово: ${x.title}"></button><a href="#/post/${x.post.id}"><b>${x.title}</b><small>${[formatName(x.post.format), x.date < today ? `с ${fmtDate(x.date)}` : x.date > today ? day(x.date) : 'сегодня'].join(' · ')}</small></a><time>${x.time || ''}</time></div>`;
export function contentView(d, _, q) {
  const today = todayISO(), all = alive(d.content), dated = all.filter((p) => p.date).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1)), ahead = dated.find((p) => p.date >= today && !p.publishedOn);
  const m = /^\d{4}-\d{2}$/.test(q.get('m') || '') ? q.get('m') : dated.some((p) => p.date.startsWith(today.slice(0, 7))) || !ahead ? today.slice(0, 7) : ahead.date.slice(0, 7);
  const list = dated.filter((p) => p.date.startsWith(m)), ideas = all.filter((p) => !p.date), work = contentItems(d).filter((x) => !x.done && x.date <= addDays(today, 7)), best = all.filter((p) => p.publishedOn && Number((p.stats || {}).views)).sort((a, b) => b.stats.views - a.stats.views).slice(0, 5);
  const card = (p) => html`<a class="bigcard" href="#/post/${p.id}" style="--c:${CONTENT_COLOR}"><span class="row"><b>${p.title}</b><em>${status(p)}</em></span><span class="tags"><i>${formatName(p.format)}</i>${p.date ? html`<i>${day(p.date)}${p.time ? `, ${p.time}` : ''}</i>` : ''}</span></a>`;
  return html`${head('Контент', html`${topRight()}<a class="btn small" href="#/post/new">Добавить</a>`)}
  ${work.length ? html`<section class="panel"><div class="row"><h2>Сделать за неделю</h2><a class="link" href="#/board/content">Все задачи</a></div><div class="todos">${work.map((x) => todo(x, today))}</div></section>` : ''}
  <div class="calnav mnav"><a class="ib" href="#/content?m=${shift(m, -1)}" aria-label="Прошлый месяц">${icon('back')}</a><h2>${cap(fmtDate(`${m}-01`, { month: 'long', year: 'numeric' }).replace(' г.', ''))}</h2><a class="ib" href="#/content?m=${shift(m, 1)}" aria-label="Следующий месяц">${icon('next')}</a></div>
  ${list.length ? html`<p class="sub">Публикаций: ${list.filter((p) => p.format !== 'profile').length}, вышло: ${list.filter((p) => p.publishedOn && p.format !== 'profile').length}</p><div class="cards">${list.map(card)}</div>` : empty('На этот месяц публикаций пока нет.')}
  ${ideas.length ? html`<h2>Идеи без даты</h2><div class="cards">${ideas.map(card)}</div>` : ''}
  ${best.length ? html`<section class="panel"><h2>Что смотрели больше всего</h2>${best.map((p) => html`<p class="row"><a class="link" href="#/post/${p.id}">${p.title}</a><span class="sub">${formatName(p.format)}, ${n(p.stats.views)}</span></p>`)}</section>` : ''}`;
}
export function postView(d, id) {
  const p = byId(d.content, id); if (!p) return html`${head('Публикация', '', '#/content')}${empty('Публикация не найдена.')}`;
  const today = todayISO(), out = !!p.publishedOn, look = p.format === 'profile', st = p.stats || {}, part = (name, text, copy) => (text ? html`<section class="panel"><div class="row"><h2>${name}</h2>${copy ? html`<button class="btn small" data-act="content-copy" data-id="${id}">Скопировать</button>` : ''}</div><p class="msg">${text}</p></section>` : '');
  return html`${head(p.title, html`<a class="link" href="#/post/${id}/edit">Изменить</a>`, p.date ? `#/content?m=${p.date.slice(0, 7)}` : '#/content')}
  <p class="date">${[formatName(p.format), p.date ? fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'без даты', p.time].filter(Boolean).join(', ')}</p>
  <section class="panel"><h2>${status(p)}</h2>${(p.steps || []).map((s) => { const on = p.date ? addDays(p.date, -(Number(s.before) || 0)) : ''; return html`<label class="tick step-tick"><input type="checkbox" data-content-step="${s.id}" data-id="${id}" ${s.done ? 'checked' : ''}><span>${s.title}${on ? html`<small class="sub ${!s.done && !out && on < today ? 'warn' : ''}">${day(on)}</small>` : ''}</span></label>`; })}
    <button class="btn ${out ? 'ghost' : ''}" data-act="content-done" data-id="${id}" data-step="">${out ? `${look ? 'Готово' : 'Опубликовано'} ${fmtDate(p.publishedOn)}. Вернуть в план` : look ? 'Всё готово' : 'Опубликовано'}</button></section>
  ${part('Сценарий', p.script)}${part('Кадры', p.shots)}${part('Обложка', p.cover)}${part(look ? 'Что сделать' : 'Текст', p.text, true)}
  ${out && !look ? html`<form data-form="content-stats" data-id="${id}" class="panel"><h2>Результат</h2><p class="hint">Цифры из статистики Instagram. Лучше вписать через неделю после выхода.</p><div class="cols">${STATS.map(([k, name]) => field(name, k, st[k], { type: 'number', mode: 'numeric', min: 0 }))}</div><button class="btn small">Сохранить</button></form>` : ''}`;
}
export function postForm(d, id, q) {
  const p = byId(d.content, id) || { format: 'post', date: q.get('date') || '' }, steps = p.id ? p.steps || [] : stepsFor(p.format);
  return html`${head(p.id ? 'Изменить публикацию' : 'Новая публикация', '', p.id ? `#/post/${id}` : '#/content')}<form data-form="content" data-id="${p.id || ''}" class="panel">${field('Тема', 'title', p.title, { required: true })}${select('Что это', 'format', p.format, FORMATS)}
  <div class="two">${field('Дата публикации', 'date', p.date, { type: 'date' })}${field('Время', 'time', p.time, { type: 'time' })}</div><p class="hint">Без даты публикация останется в идеях.</p>
  ${field('Сценарий', 'script', p.script, { area: true, rows: 5 })}${field('Кадры', 'shots', p.shots, { area: true, rows: 3, ph: 'Какие фото или видео нужны' })}${field('Обложка', 'cover', p.cover)}${field('Текст', 'text', p.text, { area: true, rows: 9 })}
  <h3>Подготовка</h3><p class="hint">Что сделать и за сколько дней до публикации. Лишнее оставь пустым.</p>${Array.from({ length: Math.max(MAX_STEPS, steps.length) }, (_, i) => { const s = steps[i] || {}; return html`<div class="prep"><input type="hidden" name="sid${i}" value="${s.id || ''}"><input name="stitle${i}" value="${s.title || ''}" aria-label="Шаг ${i + 1}" placeholder="Шаг ${i + 1}"><input name="sbefore${i}" type="number" min="0" value="${s.before ?? ''}" aria-label="За сколько дней" placeholder="дней"></div>`; })}
  <button class="btn">Сохранить</button></form>${p.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="content" data-id="${id}" data-to="#/content">Удалить</button></p>` : ''}`;
}
