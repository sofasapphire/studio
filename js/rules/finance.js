// Доходы. Съёмка считается по дате съёмки, за вычетом долей и части, оплаченной сертификатом;
// сертификат — по дате продажи. Заявки, отменённые и будущие съёмки не входят.
import { alive } from './records.js';
import { moneyOf, num } from './money.js';
export const CERT_TYPE = '#cert';
export function incomeOf(d, today) {
  const shoots = alive(d.shoots).filter((s) => !s.cancelled && s.stage !== 'lead' && s.date && s.date <= today).map((s) => {
    const m = moneyOf(s); return { shoot: s, date: s.date, typeId: s.typeId || '', clientId: s.clientId, hours: num(s.hours), sum: m.net - m.cert, worth: m.net, priced: m.total > 0 };
  });
  const certs = alive(d.certs).filter((c) => c.soldOn && c.soldOn <= today).map((c) => ({ cert: c, date: c.soldOn, typeId: CERT_TYPE, clientId: c.buyerId, hours: 0, sum: num(c.amount), priced: num(c.amount) > 0 }));
  return [...shoots, ...certs];
}
// Средние считаются по стоимости съёмки: оплаченная сертификатом тоже стоит своих денег.
// Средние: за съёмку — по съёмкам с ценой; за день — по дням с такими съёмками; за час — только где указаны часы.
export function summary(list) {
  const shoots = list.filter((x) => x.shoot), priced = shoots.filter((x) => x.priced), timed = priced.filter((x) => x.hours);
  const add = (l, k) => l.reduce((a, x) => a + x[k], 0), sum = add(list, 'sum'), own = add(priced, 'worth'), daysN = new Set(priced.map((x) => x.date)).size, h = add(timed, 'hours');
  return { sum, count: shoots.length, avg: priced.length ? own / priced.length : 0, days: daysN, perDay: daysN ? own / daysN : 0, hours: h, timed: timed.length, perHour: h ? add(timed, 'worth') / h : 0 };
}
// Какая цена у вида съёмки встречалась чаще всего за год до последней такой съёмки. Меньше трёх съёмок — не показываем.
export function usualPrice(d, typeId) {
  const list = alive(d.shoots).filter((s) => !s.cancelled && s.typeId === typeId && s.date && num(s.price)), end = list.map((s) => s.date).sort().at(-1) || '', year = list.filter((s) => s.date > `${Number(end.slice(0, 4)) - 1}${end.slice(4)}`), n = new Map();
  for (const s of year) n.set(num(s.price), (n.get(num(s.price)) || 0) + 1);
  const [price, count] = [...n].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || []; return year.length > 2 && count > 1 ? { price, n: count, all: year.length } : null;
}
export function groupBy(list, key) {
  const m = new Map(); for (const x of list) { const k = key(x); m.set(k, [...(m.get(k) || []), x]); }
  return [...m].map(([id, l]) => ({ id, list: l, ...summary(l) }));
}
