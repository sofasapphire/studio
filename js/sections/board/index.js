// Задачи по образцу Битрикс24: список, канбан, сроки и карточка задачи. Съёмки — канбан по этапам.
import * as store from '../../core/store.js';
import { $, html, toast, isWide } from '../../core/ui.js';
import { chatForm } from '../../core/chat.js';
import { go, render } from '../../core/router.js';
import { resolveClient } from '../../core/people.js';
import { byId, columnsOf, columnOf, dueDate, norm, todayISO } from '../../rules/index.js';
import { setStage } from '../shoots/index.js';
import { moveContent } from '../content/index.js';
import { boardView, taskForm, taskCard, columnsView, columnEdit, columnNew, pill } from './view.js';
const isDone = (columnId) => !!(columnsOf(store.data).find((c) => c.id === columnId) || {}).done;
const patch = (id, v) => (id.startsWith('content:') ? moveContent(id.slice(8), v) : store.save('tasks', { id, ...v }));
// kind: stage — этап съёмки, due — срок, task — стадия задачи.
async function move(kind, id, to) {
  try {
    if (kind === 'stage') await setStage(id, to);
    else if (kind === 'due') { if (to === 'late') throw new Error('В просроченные перенести нельзя'); await patch(id, to === 'done' ? { done: true } : { done: false, date: dueDate(to, todayISO()) }); }
    else await patch(id, isDone(to) ? { done: true } : { done: false, columnId: to });
  } catch (e) { toast(e.message); }
  render();
}
// Поиск прячет лишние карточки, экран не перерисовывается.
let find = '';
function applyFind() { const q = norm(find); document.querySelectorAll('[data-text]').forEach((x) => { x.hidden = !!q && !x.dataset.text.includes(q); }); }
// Карточка задачи сохраняется сама через полсекунды после ввода. Клиент — когда имя дописано, чтобы не заводить лишних.
let waiting = null, timer;
function cardSave(f, withClient) {
  const v = Object.fromEntries(new FormData(f)), id = f.dataset.id, mark = $('[data-saved]', f); mark.textContent = '';
  if (!withClient && waiting && waiting.id === id) withClient = waiting.withClient;
  waiting = { id, withClient, async run() {
    waiting = null; clearTimeout(timer); const t = byId(store.data.tasks, id); if (!t) return;
    if (!v.title.trim()) { mark.textContent = 'Впиши название, чтобы сохранить'; return; }
    const done = isDone(v.columnId), r = { title: v.title.trim(), note: v.note, date: v.date, time: v.time, kind: v.kind, promise: v.kind === 'promise', shootId: v.shootId, mins: Number(v.mins) || '', done, ...(!done && v.columnId !== columnOf(t, columnsOf(store.data)) && { columnId: v.columnId }) };
    if (withClient) r.clientId = await resolveClient(v.client, t.clientId);
    await store.save('tasks', { id, ...r }); mark.textContent = 'Сохранено'; const p = $('[data-pill]', f); if (p) p.innerHTML = pill(r, todayISO());
  } };
  clearTimeout(timer); timer = setTimeout(() => waiting && waiting.run(), 500);
}
const flush = async () => { if (waiting) await waiting.run(); };
document.addEventListener('change', (e) => { const f = e.target.form; if (f && f.dataset.form === 'task-quick') { cardSave(f, e.target.name === 'client'); flush(); } });
const task = (id) => byId(store.data.tasks, id);
// Где лежат комментарии карточки: см. core/chat.js.
function talkOf(key) {
  const [id, step] = key.replace(/^(content|shoot):/, '').split('/'), col = key.startsWith('content:') ? 'content' : key.startsWith('shoot:') ? 'shoots' : 'tasks';
  return { col, rec: byId(store.data[col], id), step };
}
async function saveOrder(cols) { for (const [i, c] of cols.entries()) await store.save('columns', { id: c.id, order: i + 1 }); }
const taken = (name, id) => columnsOf(store.data).some((c) => c.id !== id && norm(c.name) === norm(name));
// Новая стадия встаёт перед «Готово».
async function addColumn(name) {
  if (taken(name)) throw new Error('Такая стадия уже есть');
  const cols = columnsOf(store.data), at = cols.findIndex((c) => c.done), c = await store.save('columns', { name, order: 99 }); cols.splice(at < 0 ? cols.length : at, 0, c); await saveOrder(cols);
}
const openEdit = (id) => { const b = $(`[data-act=col-edit][data-id="${id}"]`); if (b) b.closest('h2').insertAdjacentHTML('afterend', columnEdit(store.data, id)); return b; };
// Страница стадий: название сохраняется при выходе из поля, строка переносится пальцем, мышкой или стрелками.
document.addEventListener('change', async (e) => {
  const i = e.target, id = i.dataset && i.dataset.stageName; if (!id) return;
  const was = byId(columnsOf(store.data), id).name, name = i.value.trim(), bad = !name ? 'Название не может быть пустым' : taken(name, id) ? 'Такая стадия уже есть' : '';
  if (bad) { i.value = was; toast(bad); return; } i.value = name; if (name !== was) { await store.save('columns', { id, name }); toast('Сохранено'); }
});
const stageOrder = async () => { const cols = columnsOf(store.data); await saveOrder([...document.querySelectorAll('[data-stage]')].map((x) => byId(cols, x.dataset.stage))); render(); };
document.addEventListener('keydown', async (e) => {
  if (e.key === 'Enter' && e.target.matches('[data-stage-name]')) { e.target.blur(); return; }
  const by = { ArrowUp: -1, ArrowDown: 1 }[e.key], g = by && e.target.closest('[data-grip]'); if (!g) return; e.preventDefault();
  const row = g.closest('[data-stage]'), to = by < 0 ? row.previousElementSibling : row.nextElementSibling; if (!to) return;
  if (by < 0) to.before(row); else to.after(row); await stageOrder(); $(`[data-stage="${row.dataset.stage}"] [data-grip]`).focus();
});
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('[data-grip]'); if (!g || e.button) return; e.preventDefault(); if (document.activeElement) document.activeElement.blur();
  const row = g.closest('[data-stage]'), list = row.parentElement, ids = () => [...list.children].map((x) => x.dataset.stage).join(), was = ids(); g.setPointerCapture(e.pointerId); row.classList.add('moving');
  const onMove = (m) => { const prev = row.previousElementSibling, next = row.nextElementSibling, mid = (x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }; if (prev && m.clientY < mid(prev)) prev.before(row); else if (next && m.clientY > mid(next)) next.after(row); };
  const end = () => { document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end); row.classList.remove('moving'); if (ids() !== was) stageOrder(); };
  document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
});
// Доска или список: последний выбор запоминается на устройстве.
function viewOf(q) { const v = q.get('v'); if (v) localStorage.setItem('boardView', v); return (v || localStorage.getItem('boardView')) && ['list', 'due'].includes(v || localStorage.getItem('boardView')) ? v || localStorage.getItem('boardView') : 'board'; }
let drag = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('[data-card]'); if (c) { drag = { id: c.dataset.card, from: c.closest('[data-drop]').dataset.col }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.id); } });
document.addEventListener('dragover', (e) => { const z = drag && e.target.closest('[data-drop]'); document.querySelectorAll('.col.over').forEach((x) => x !== z && x.classList.remove('over')); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('drop', (e) => { const z = drag && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); if (z.dataset.col !== drag.from) move(z.dataset.drop, drag.id, z.dataset.col); } drag = null; });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.col.over').forEach((x) => x.classList.remove('over')); });
export default {
  routes: { board: (d, tab, q) => boardView(d, tab, viewOf(q), find), task: (d, id, q) => (id === 'new' ? taskForm(d, q) : taskCard(d, id)), columns: columnsView }, nav: { task: 'board', columns: 'board' },
  ready() {
    applyFind(); if (isWide()) return;
    // На телефоне доска открывается на первой колонке с карточками, а не на пустой.
    const board = $('.board'), full = board && [...board.children].find((x) => $('.card', x)); if (full && full !== board.children[0]) board.scrollLeft = full.offsetLeft - board.offsetLeft - (board.clientWidth - full.offsetWidth) / 2;
  },
  async input(e, f) {
    const s = e.target;
    if ('find' in s.dataset) { find = s.value; applyFind(); return; }
    if (s.dataset.check) { await flush(); await store.save('tasks', { id: s.dataset.id, checks: task(s.dataset.id).checks.map((x) => (x.id === s.dataset.check ? { ...x, done: s.checked } : x)) }); render(); return; }
    if (f && f.dataset.form === 'task-quick') cardSave(f);
  },
  actions: {
    'tile-next'(b) { return move('task', b.dataset.id, b.dataset.to); },
    async 'card-done'(b) { await patch(b.dataset.id, { done: b.getAttribute('aria-pressed') !== 'true' }); render(); },
    // «+» под заголовком колонки открывает строку для быстрой задачи.
    quick(b) { const { col, by } = b.dataset; b.outerHTML = html`<form data-form="quick" data-col="${col}" data-by="${by}" class="quick-form"><input name="title" required placeholder="Быстрая задача" aria-label="Быстрая задача" autocomplete="off"><button class="btn small">Добавить</button></form>`; $(`[data-form=quick][data-col="${col}"] input`).focus(); },
    async 'task-hot'(b) { await flush(); await store.save('tasks', { id: b.dataset.id, hot: !task(b.dataset.id).hot }); render(); },
    async 'task-stage'(b) { await flush(); const to = b.dataset.to; await store.save('tasks', { id: b.dataset.id, ...(to === 'done' ? { done: true } : to === 'open' ? { done: false } : { done: false, columnId: to }) }); render(); toast({ done: 'Задача завершена', open: 'Задача снова в работе' }[to] || 'Задача начата'); },
    async 'check-del'(b) { await flush(); await store.save('tasks', { id: b.dataset.id, checks: task(b.dataset.id).checks.filter((x) => x.id !== b.dataset.checkId) }); render(); },
    'talk-open'(b) { b.outerHTML = html`${chatForm(b.dataset.id)}`; const f = [...document.querySelectorAll('[data-form=task-talk]')].find((x) => x.dataset.id === b.dataset.id); f.text.focus(); },
    async 'talk-del'(b) { if (!confirm('Удалить комментарий?')) return; await flush(); const { col, rec } = talkOf(b.dataset.id); await store.save(col, { id: rec.id, comments: rec.comments.filter((x) => x.id !== b.dataset.com) }); render(); },
    async 'task-done'(b) { const t = byId(store.data.tasks, b.dataset.id); await store.save('tasks', { id: t.id, done: !t.done }); render(); },
    'col-edit'(b) { const id = b.dataset.id, was = $(`[data-form=col-edit][data-id="${id}"]`); document.querySelectorAll('[data-form=col-edit]').forEach((x) => x.remove()); if (!was) { openEdit(id); $('[data-form=col-edit] input').focus(); } },
    'col-new'() { const b = $('.newcol [data-act=col-new]'); if (b) b.outerHTML = columnNew(); const i = $('[data-form=col-new] input'); i.scrollIntoView({ block: 'nearest', inline: 'center' }); i.focus(); },
    async 'column-move'(b) { const cols = columnsOf(store.data), i = cols.findIndex((c) => c.id === b.dataset.id), [c] = cols.splice(i, 1); cols.splice(i + Number(b.dataset.by), 0, c); await saveOrder(cols); render(); const e = openEdit(c.id); if (e) e.scrollIntoView({ block: 'nearest', inline: 'center' }); },
    async 'column-del'(b) { if (columnsOf(store.data).length < 3) { toast('Нужна хотя бы одна обычная колонка'); return; } const id = b.dataset.id, cols = columnsOf(store.data), c = byId(cols, id), left = cols.filter((x) => x.id !== id), to = byId(left, columnOf({ kind: 'work' }, left)); if (confirm(`Удалить стадию «${c.name}»? Задачи не пропадут, они перейдут в «${to.name}».`)) { await store.remove('columns', b.dataset.id); render(); } },
  },
  forms: {
    async task(v) { await store.save('tasks', { ...v, mins: Number(v.mins) || '' }); render(); toast('Добавлено'); },
    async card(v) {
      const clientId = await resolveClient(v.client), done = isDone(v.columnId);
      await store.save('tasks', { title: v.title.trim(), kind: v.kind, promise: v.kind === 'promise', mins: Number(v.mins) || '', clientId, shootId: v.shootId, date: v.date, time: v.time, note: v.note, done, ...(!done && { columnId: v.columnId }) }); go('#/board');
    },
    async quick(v, f) {
      const { col, by } = f.dataset, kind = location.hash.startsWith('#/board/personal') ? 'personal' : col === 'c-promise' ? 'promise' : 'work';
      await store.save('tasks', { title: v.title.trim(), kind, promise: kind === 'promise', done: false, date: by === 'due' ? dueDate(col, todayISO()) : '', ...(by === 'task' && { columnId: col }) });
      render(); const b = $(`[data-act=quick][data-col="${col}"]`); if (b) b.click();
    },
    'task-quick'(v, f) { cardSave(f, true); return flush(); },
    async 'check-add'(v, f) { await flush(); const t = task(f.dataset.id); await store.save('tasks', { id: t.id, checks: [...(t.checks || []), { id: store.uid(), text: v.text.trim(), done: false }] }); render(); $('[data-form=check-add] input').focus(); },
    async 'task-talk'(v, f) {
      const text = v.text.trim(); if (!text) return; await flush(); const { col, rec, step } = talkOf(f.dataset.id);
      await store.save(col, { id: rec.id, comments: [...(rec.comments || []), { id: store.uid(), date: todayISO(), time: new Date().toTimeString().slice(0, 5), text, ...(step && { step }) }] }); render(); toast('Комментарий сохранён');
    },
    async 'col-edit'(v, f) { const id = f.dataset.id, name = v.name.trim(); if (!name) return; if (taken(name, id)) throw new Error('Такая стадия уже есть'); await store.save('columns', { id, name }); render(); toast('Сохранено'); },
    async 'col-new'(v) { if (!v.name.trim()) return; await addColumn(v.name.trim()); render(); toast('Стадия добавлена'); const i = $('.stageadd input'); if (i) i.focus(); },
  },
};
