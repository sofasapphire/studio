// Канбан: дела и обещания в своих колонках, съёмки — по этапам. Перенос мышью или списком в карточке.
import * as store from '../../core/store.js';
import { toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { resolveClient } from '../../core/people.js';
import { byId, columnsOf } from '../../rules/index.js';
import { setStage } from '../shoots/index.js';
import { boardView, taskForm, columnsView } from './view.js';
const isDone = (columnId) => !!(columnsOf(store.data).find((c) => c.id === columnId) || {}).done;
async function move(kind, id, to) {
  if (kind === 'stage') await setStage(id, to); else await store.save('tasks', isDone(to) ? { id, done: true } : { id, done: false, columnId: to });
  render();
}
async function saveOrder(cols) { for (const [i, c] of cols.entries()) await store.save('columns', { id: c.id, name: c.name, done: !!c.done, order: i + 1 }); }
let drag = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('[data-card]'); if (c) { drag = { id: c.dataset.card, from: c.closest('[data-drop]').dataset.col }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.id); } });
document.addEventListener('dragover', (e) => { const z = drag && e.target.closest('[data-drop]'); document.querySelectorAll('.col.over').forEach((x) => x !== z && x.classList.remove('over')); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('drop', (e) => { const z = drag && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); if (z.dataset.col !== drag.from) move(z.dataset.drop, drag.id, z.dataset.col); } drag = null; });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.col.over').forEach((x) => x.classList.remove('over')); });
export default {
  routes: { board: boardView, task: taskForm, columns: columnsView }, nav: { task: 'board', columns: 'board' },
  input(e) { const s = e.target; if (s.dataset.move) move(s.dataset.move, s.dataset.id, s.value); },
  actions: {
    async 'task-done'(b) { const t = byId(store.data.tasks, b.dataset.id); await store.save('tasks', { id: t.id, done: !t.done }); render(); },
    async 'column-move'(b) { const cols = columnsOf(store.data), i = cols.findIndex((c) => c.id === b.dataset.id), [c] = cols.splice(i, 1); cols.splice(i + Number(b.dataset.by), 0, c); await saveOrder(cols); render(); },
    async 'column-del'(b) { if (columnsOf(store.data).length < 3) { toast('Нужна хотя бы одна обычная колонка'); return; } if (confirm('Удалить колонку? Карточки останутся.')) { await store.remove('columns', b.dataset.id); render(); } },
  },
  forms: {
    async task(v) { await store.save('tasks', { ...v, mins: Number(v.mins) || '' }); render(); toast('Добавлено'); },
    async card(v, f) {
      const old = byId(store.data.tasks, f.dataset.id), clientId = await resolveClient(v.client, old && old.clientId), done = isDone(v.columnId);
      await store.save('tasks', { ...(old && { id: old.id }), title: v.title.trim(), kind: v.kind, promise: v.kind === 'promise', mins: Number(v.mins) || '', clientId, shootId: v.shootId, date: v.date, time: v.time, note: v.note, done, ...(!done && { columnId: v.columnId }) }); go('#/board');
    },
    async columns(v) {
      const cols = columnsOf(store.data).map((c) => ({ ...c, name: v['name:' + c.id].trim() || c.name })); await saveOrder(cols);
      if (v.newName.trim()) await store.save('columns', { name: v.newName.trim(), order: cols.length + 0.5 - (cols.at(-1).done ? 1 : 0) }); render(); toast('Сохранено');
    },
  },
};
