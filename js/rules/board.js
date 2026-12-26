// Доска задач. Колонки: стандартные плюс data.columns. Карточки: data.tasks с полем columnId.
import { alive, withDefaults } from './records.js';
import { kindOf } from './tasks.js';
import { contentItems, formatName } from './content.js';
import { addDays, daysBetween, fmtDate, days } from './dates.js';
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
// Карточки доски: дела и подготовка публикаций в одном виде. Контент среди всех дел показан на AHEAD дней вперёд, целиком он на своей вкладке.
export const AHEAD = 14;
export function boardCards(d, cols, tab, today) {
  const tasks = tab === 'content' ? [] : alive(d.tasks).filter((t) => tab === 'all' || (kindOf(t) === 'personal') === (tab === 'personal')).map((t) => ({ id: t.id, title: t.title, date: t.date, time: t.time, mins: Number(t.mins) || 0, hot: !!t.hot, checks: t.checks || [], talk: (t.comments || []).length, clientId: t.clientId, kind: kindOf(t), done: !!t.done, col: columnOf(t, cols), href: `#/task/${t.id}` }));
  const content = tab === 'personal' ? [] : contentItems(d).filter((x) => tab === 'content' || (x.date <= addDays(today, AHEAD) && (!x.done || x.date >= addDays(today, -AHEAD)))).map((x) => ({
    id: `content:${x.post.id}/${x.step ? x.step.id : ''}`, title: x.step ? x.step.title : x.post.format === 'profile' ? 'Всё готово' : 'Опубликовать', about: `${formatName(x.post.format)}: ${x.post.title}`, date: x.date, time: x.time || '', kind: 'content', talk: (x.post.comments || []).filter((c) => (c.step || '') === (x.step ? x.step.id : '')).length, done: x.done, col: columnOf({ done: x.done, columnId: (x.step || x.post).columnId }, cols), href: `#/post/${x.post.id}` }));
  return [...tasks, ...content].sort((a, b) => ((a.date || '9999') + (a.time || '') < (b.date || '9999') + (b.time || '') ? -1 : 1));
}
// Режим «Сроки»: колонка зависит от срока, перенос карточки меняет срок.
const DUE = [['late', 'Просрочены'], ['today', 'На сегодня'], ['week', 'На этой неделе'], ['next', 'На следующей неделе'], ['later', 'Позже'], ['none', 'Без срока'], ['done', 'Завершены']];
const sunday = (today) => addDays(today, (7 - new Date(today + 'T00:00:00Z').getUTCDay()) % 7);
export const dueColumns = (today) => DUE.filter(([id]) => id !== 'week' || sunday(today) !== today);
export function dueOf(c, today) {
  if (c.done) return 'done'; if (!c.date) return 'none';
  const end = sunday(today); return c.date < today ? 'late' : c.date === today ? 'today' : c.date <= end ? 'week' : c.date <= addDays(end, 7) ? 'next' : 'later';
}
// Срок после переноса: конец недели. Для «Просрочены» срока нет, туда не переносят.
export const dueDate = (id, today) => ({ today, week: sunday(today), next: addDays(sunday(today), 7), later: addDays(sunday(today), 14), none: '' })[id];
// Подпись и цвет срока: [текст, вид].
export function duePill(c, today) {
  if (!c.date) return ['Без срока', 'none'];
  const n = daysBetween(today, c.date), at = c.time ? `, ${c.time}` : '', day = fmtDate(c.date, { day: 'numeric', month: c.date.slice(0, 4) === today.slice(0, 4) ? 'long' : 'short', ...(c.date.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) }).replace(' г.', '');
  if (c.done) return [day + at, 'was'];
  return n < 0 ? [`− ${days(-n)}`, 'late'] : n === 0 ? [`Сегодня${at}`, 'today'] : n === 1 ? [`Завтра${at}`, 'soon'] : [day + at, n <= 7 ? 'week' : 'far'];
}
