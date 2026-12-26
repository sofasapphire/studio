// Доска задач. Колонки: стандартные плюс data.columns. Карточки: data.tasks с полем columnId.
import { alive, withDefaults } from './records.js';
import { kindOf } from './tasks.js';
const COLUMNS = [
  { id: 'c-promise', name: 'Обещания клиентам', order: 1 }, { id: 'c-todo', name: 'Сделать', order: 2 },
  { id: 'c-doing', name: 'В работе', order: 3 }, { id: 'c-done', name: 'Готово', order: 4, done: true },
];
export const columnsOf = (d) => withDefaults(COLUMNS, d.columns);
// Готовые дела всегда в колонке «Готово», остальные — в своей или в первой обычной.
export function columnOf(t, cols) {
  if (t.done) return (cols.find((c) => c.done) || {}).id;
  const own = cols.find((c) => c.id === t.columnId && !c.done);
  return (own || cols.find((c) => c.id === (kindOf(t) === 'promise' ? 'c-promise' : 'c-todo')) || cols.find((c) => !c.done) || {}).id;
}
export const cardsOf = (d, cols, id) => alive(d.tasks).filter((t) => columnOf(t, cols) === id)
  .sort((a, b) => ((a.date || '9999') < (b.date || '9999') ? -1 : 1));
