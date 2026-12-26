import { alive, byId } from './records.js';
import { settingsOf } from './settings.js';
import { num, moneyOf } from './money.js';
import { loyaltyOf } from './loyalty.js';
import { fmtDate, days, plural } from './dates.js';

// --- скрипты ---
export const SCRIPT_STAGES = [
  ['first', 'Первый ответ'], ['followup', 'Если клиент молчит'], ['booking', 'Бронь и предоплата'], ['prep', 'Памятка перед съёмкой'],
  ['thanks', 'После съёмки'], ['delivery', 'Отдача фото'], ['download', 'Напомнить скачать'], ['review', 'Попросить отзыв'],
  ['loyalty', 'Постоянным клиентам'], ['other', 'Другое'],
];
export function scriptsFor(d, stage, typeId) {
  const fit = alive(d.scripts).filter((x) => (!stage || x.stage === stage) && (!x.typeId || x.typeId === typeId));
  return fit.sort((a, b) => (b.typeId ? 1 : 0) - (a.typeId ? 1 : 0));
}
export function fillScript(text, d, s, pack) {
  const st = settingsOf(d);
  s = s || {};
  const c = byId(d.clients, s.clientId), p = pack || byId(d.packages, s.packageId), t = byId(d.types, s.typeId || (p && p.typeId));
  const price = s.id ? moneyOf(s) : { total: p ? num(p.price) : 0, left: 0 };
  const cash = (v) => (v ? `${v} ${st.currency}` : '');
  const hours = num(s.hours) || (p && num(p.hours));
  const v = {
    имя: s.who || (c && c.name), дата: fmtDate(s.date), время: s.time, место: s.place, вид: t && t.name.toLowerCase(), пакет: p && p.name,
    часы: hours && `${hours} ${Number.isInteger(hours) ? plural(hours, 'час', 'часа', 'часов') : 'часа'}`, цена: cash(price.total),
    предоплата: cash(Math.round((price.total * num(st.prepayPercent)) / 100)), остаток: s.id ? `${price.left} ${st.currency}` : '',
    скидка: s.clientId ? `${loyaltyOf(d, s.clientId, s.id).percent}%` : '', ссылка: s.gallery, хранение: fmtDate(s.galleryUntil),
    срок: days(num(st.deliveryDays)), состав: p && p.includes,
  };
  return text.replace(/\{([а-яё]+)\}/gi, (m, k) => (k.toLowerCase() in v ? v[k.toLowerCase()] || '___' : m));
}
