// Расходы: { date, amount, cat, note }. Считаются отдельно от долей в съёмке.
import { alive } from './records.js';
import { num } from './money.js';
export const EXPENSE_CATS = ['Студия', 'Дорога', 'Техника', 'Реклама', 'Программы и сервисы', 'Печать и подарки', 'Обучение', 'Налоги', 'Другое'];
export const expensesOf = (d, from, to) => alive(d.expenses).filter((x) => x.date && (!from || x.date >= from) && (!to || x.date <= to)).sort((a, b) => (a.date < b.date ? 1 : -1));
export const expenseSum = (list) => list.reduce((a, x) => a + num(x.amount), 0);
export function byCategory(list) {
  const m = new Map(); for (const x of list) m.set(x.cat || 'Другое', (m.get(x.cat || 'Другое') || 0) + num(x.amount));
  return [...m].map(([name, sum]) => ({ name, sum })).sort((a, b) => b.sum - a.sum);
}
