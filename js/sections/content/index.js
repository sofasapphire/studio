// Контент-план для Instagram. Готовый план приходит из content.json закрытого репозитория (core/store.js, pullPlan), правила — rules/content.js.
import * as store from '../../core/store.js';
import { copy } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { byId, todayISO, fmtDate, daysBetween, editedFields, stepsFor, STATS } from '../../rules/index.js';
import { contentView, postView, postForm } from './view.js';
const find = (id) => byId(store.data.content, id);
const patchStep = (p, sid, v) => store.save('content', { id: p.id, steps: p.steps.map((s) => (s.id === sid ? { ...s, ...v } : s)) });
const setStep = (p, sid, done) => patchStep(p, sid, { done });
// Карточка на доске задач: key — «публикация/шаг», без шага это сама публикация.
export function moveContent(key, { done, columnId, date }) {
  const [id, sid] = key.split('/'), p = find(id), v = columnId === undefined ? {} : { columnId };
  if (date === '') throw new Error('Без срока нельзя: дата подготовки считается от даты публикации');
  if (date) {
    if (!sid) return store.save('content', { id, date, publishedOn: '', edited: editedFields(p, { date }) });
    const before = daysBetween(date, p.date); if (before < 0) throw new Error(`Публикация ${fmtDate(p.date)}. Подготовка должна быть раньше`);
    const steps = p.steps.map((s) => (s.id === sid ? { ...s, before, done: false } : s)); return store.save('content', { id, steps, edited: editedFields(p, { steps }) });
  }
  return sid ? patchStep(p, sid, { done, ...v }) : store.save('content', { id, publishedOn: done ? p.publishedOn || todayISO() : '', ...v });
}
// Доска или календарь: последний выбор запоминается на устройстве.
function viewOf(q) { const v = q.get('v'); if (v) localStorage.setItem('contentView', v); return (v || localStorage.getItem('contentView')) === 'month' ? 'month' : 'board'; }
export default {
  routes: { content: (d, _, q) => contentView(d, q, viewOf(q)), post: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? postForm(d, id, q) : postView(d, id)) }, nav: { post: 'content' },
  async input(e, f) {
    const sid = e.target.dataset.contentStep; if (sid) { await setStep(find(e.target.dataset.id), sid, e.target.checked); render(); return; }
    // У новой публикации шаги подставляются по формату.
    if (f && f.dataset.form === 'content' && e.target.name === 'format' && !f.dataset.id) { const s = stepsFor(e.target.value); for (let i = 0; f[`stitle${i}`]; i++) { f[`sid${i}`].value = s[i] ? s[i].id : ''; f[`stitle${i}`].value = s[i] ? s[i].title : ''; f[`sbefore${i}`].value = s[i] ? s[i].before : ''; } }
  },
  actions: {
    async 'content-done'(b) { const p = find(b.dataset.id); if (b.dataset.step) await setStep(p, b.dataset.step, true); else await store.save('content', { id: p.id, publishedOn: p.publishedOn ? '' : todayISO() }); render(); },
    'content-copy'(b) { copy(find(b.dataset.id).text, b); },
  },
  forms: {
    async content(v, f) {
      const old = find(f.dataset.id), steps = [];
      for (let i = 0; `stitle${i}` in v; i++) if (v[`stitle${i}`].trim()) { const id = v[`sid${i}`] || store.uid(), was = old && (old.steps || []).find((s) => s.id === id); steps.push({ id, title: v[`stitle${i}`].trim(), before: Number(v[`sbefore${i}`]) || 0, done: !!(was && was.done), ...(was && was.columnId && { columnId: was.columnId }) }); }
      const r = { title: v.title.trim(), format: v.format, date: v.date, time: v.time, script: v.script.trim(), shots: v.shots.trim(), cover: v.cover.trim(), text: v.text.trim(), steps };
      const s = await store.save('content', { ...(old && { id: old.id, edited: editedFields(old, r) }), ...r }); go(`#/post/${s.id}`);
    },
    async 'content-stats'(v, f) { await store.save('content', { id: f.dataset.id, stats: Object.fromEntries(STATS.map(([k]) => [k, v[k] === '' ? '' : Number(v[k])])) }); render(); },
  },
};
