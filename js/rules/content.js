// Контент-план: { date, time, format, title, script, text, shots, cover, steps: [{ id, title, before, done }], publishedOn, stats }.
// before — за сколько дней до публикации. Даты подготовки считаются от даты публикации, поэтому переносятся вместе с ней.
import { alive } from './records.js';
import { addDays } from './dates.js';
export const CONTENT_COLOR = '#c2568f';
export const FORMATS = [['post', 'Пост'], ['reel', 'Рилс'], ['story', 'Сторис'], ['profile', 'Оформление']];
export const FORMAT_COLORS = { post: '#7468c4', reel: '#c2568f', story: '#d9822b', profile: '#2f8f9d' };
// Готовность публикации считается сама по отметкам подготовки.
export const READY = [['idea', 'Идеи'], ['plan', 'В плане'], ['doing', 'Готовится'], ['ready', 'Можно публиковать'], ['out', 'Вышло']];
export function readyOf(p) {
  if (p.publishedOn) return 'out'; if (!p.date) return 'idea';
  const s = p.steps || [], k = s.filter((x) => x.done).length; return !k ? 'plan' : k === s.length ? 'ready' : 'doing';
}
export const formatName = (k) => (FORMATS.find((x) => x[0] === k) || FORMATS[0])[1];
export const STEPS = { post: [['Выбрать и обработать фото', 3], ['Дописать текст', 1]], reel: [['Снять видео', 5], ['Смонтировать', 2], ['Обложка и текст', 1]], story: [['Подготовить кадры', 1]], profile: [] };
export const stepsFor = (format) => (STEPS[format] || []).map(([title, before], i) => ({ id: `s${i + 1}`, title, before, done: false }));
export const STATS = [['views', 'Просмотры'], ['likes', 'Лайки'], ['comments', 'Комментарии'], ['saves', 'Сохранения'], ['shares', 'Отправили'], ['follows', 'Подписались']];
// Всё, что нужно сделать по публикациям: шаги подготовки и сама публикация.
export function contentItems(d) {
  const out = [];
  for (const p of alive(d.content)) {
    if (!p.date) continue;
    for (const s of p.steps || []) out.push({ post: p, step: s, date: addDays(p.date, -(Number(s.before) || 0)), title: `${s.title}: ${p.title}`, done: !!s.done || !!p.publishedOn });
    out.push({ post: p, step: null, date: p.date, time: p.time || '', title: `${p.format === 'profile' ? '' : 'Опубликовать: '}${p.title}`, done: !!p.publishedOn });
  }
  return out.sort((a, b) => (a.date === b.date ? (a.step ? 0 : 1) - (b.step ? 0 : 1) : a.date < b.date ? -1 : 1));
}
const FIELDS = ['date', 'time', 'format', 'title', 'script', 'text', 'shots', 'cover', 'steps'];
const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
// Какие поля изменены руками: их новая версия плана не трогает. Отметки «сделано» правкой не считаются.
const bare = (steps) => (steps || []).map(({ id, title, before }) => ({ id, title, before: Number(before) || 0 }));
export const editedFields = (old, now) => [...new Set([...(old.edited || []), ...FIELDS.filter((k) => k in now && !(k === 'steps' ? same(bare(old.steps), bare(now.steps)) : same(old[k], now[k])))])];
// План из файла content.json: возвращает записи, которые нужно сохранить. rev — номер версии публикации в плане.
export function planChanges(d, plan) {
  const out = [];
  for (const p of (plan && Array.isArray(plan.posts) ? plan.posts : [])) {
    if (!p || !p.id) continue;
    const old = (d.content || []).find((x) => x.id === p.id), rev = Number(p.rev) || 1, own = Object.fromEntries(FIELDS.filter((k) => k in p).map((k) => [k, p[k]]));
    if (old && (old.deleted || rev <= (old.planRev || 0))) continue;
    if (p.removed) { if (old && !old.publishedOn) out.push({ id: p.id, deleted: true, planRev: rev }); continue; }
    if (own.steps) own.steps = own.steps.map((s, i) => { const id = s.id || `s${i + 1}`, was = old && (old.steps || []).find((x) => x.id === id); return { id, title: s.title, before: Number(s.before) || 0, done: !!(was && was.done), ...(was && was.columnId && { columnId: was.columnId }) }; });
    else if (!old) own.steps = stepsFor(p.format);
    if (old) for (const k of old.edited || []) delete own[k];
    out.push({ id: p.id, ...own, planRev: rev });
  }
  return out;
}
