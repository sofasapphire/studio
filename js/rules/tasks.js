// Виды дел и их цвета. Свои цвета хранятся в настройках (kindColors).
import { settingsOf } from './settings.js';
export const KINDS = [['work', 'Работа', '#5b5ea6'], ['meeting', 'Встреча', '#2f8f9d'], ['promise', 'Обещание клиенту', '#3f8a6d'], ['personal', 'Личное', '#e07b39']];
export const kindOf = (t) => t.kind || (t.promise ? 'promise' : 'work');
export const kindName = (k) => (KINDS.find((x) => x[0] === k) || KINDS[0])[1];
export const kindColor = (d, k) => (settingsOf(d).kindColors || {})[k] || (KINDS.find((x) => x[0] === k) || KINDS[0])[2];
export const DURATIONS = [['', 'Не указано'], ['15', '15 минут'], ['30', '30 минут'], ['60', '1 час'], ['90', '1,5 часа'], ['120', '2 часа'], ['180', '3 часа'], ['240', '4 часа'], ['360', '6 часов'], ['480', '8 часов']];
// Задачи от Claude из файла content.json (поле tasks). Каждая добавляется один раз: правки, сроки и удаление в приложении файл не перезаписывает.
export const plannedTasks = (d, plan) => (plan && Array.isArray(plan.tasks) ? plan.tasks : [])
  .filter((p) => p && p.id && p.title && !(d.tasks || []).some((t) => t.id === p.id))
  .map((p) => ({ id: p.id, title: p.title, note: p.note || '', kind: p.kind || 'work', promise: p.kind === 'promise', date: p.date || '', time: '', done: false, checks: (p.checks || []).map((text, i) => ({ id: `k${i + 1}`, text, done: false })) }));
