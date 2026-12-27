// Сертификаты: { buyerId — кто купил, recipientId — кто пришёл, recipient — имя, пока карточки нет, typeId, packageId, amount, soldOn, validUntil, usedOn, shootId, thankedOn, againOn, note }.
import { alive, byId } from './records.js';
import { norm } from './dups.js';
import { num, moneyOf } from './money.js';
import { atLeast } from './stages.js';
import { daysBetween } from './dates.js';
export const CERT_NEW = { amount: 200, hours: 1 }; // новый сертификат: на любой вид съёмки, вид записывается, когда человек пришёл
export const CERT_WARN = 30; // за сколько дней до конца срока напоминать
// Сертификат действует полгода с даты покупки: то же число через шесть месяцев, а если его нет, последний день месяца.
export function certUntil(iso) {
  if (!iso) return '';
  const [y, m, day] = iso.split('-').map(Number), n = y * 12 + m - 1 + 6, Y = Math.floor(n / 12), M = n % 12 + 1, last = new Date(Date.UTC(2000 + Y % 400, M, 0)).getUTCDate();
  return `${String(Y).padStart(4, '0')}-${String(M).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
}
export const certState = (c, today) => (c.usedOn ? 'used' : c.validUntil && c.validUntil < today ? 'expired' : 'active');
export const CERT_STATES = { active: 'Не использован', used: 'Использован', expired: 'Срок вышел' };
export const certShoot = (d, c) => { const s = c.shootId && byId(d.shoots, c.shootId); return s && !s.deleted ? s : null; };
export const recipientOf = (d, c) => c.recipientId || (certShoot(d, c) || {}).clientId || '';
export const paidByCert = (s) => (s.payments || []).some((p) => p.certId);
// Покупатель получает +1 к скидке в день продажи. Если сертификат куплен себе, +1 даёт сама съёмка.
export const certBonus = (d, clientId) => alive(d.certs).filter((c) => { if (!clientId || c.buyerId !== clientId) return false; const s = certShoot(d, c); return !(s && s.clientId === clientId && atLeast(s, 'shot')); }).length;
// Имя неизвестно: карточки нет или она названа просто «Сертификат, март».
const unknown = (d, id) => { const c = byId(d.clients, id); return !c || /^сертификат/.test(norm(c.name)); };
export const certGaps = (d) => alive(d.certs).map((c) => ({ c, buyer: unknown(d, c.buyerId), recipient: !!c.usedOn && unknown(d, recipientOf(d, c)) })).filter((x) => x.buyer || x.recipient);
export function certStats(d, today) {
  const all = alive(d.certs), group = (key, skip) => { const m = new Map(); for (const c of all) { const k = key(c); if (skip && skip(k)) continue; const x = m.get(k) || { id: k, count: 0, sum: 0 }; x.count += 1; x.sum += num(c.amount); m.set(k, x); } return [...m.values()].sort((a, b) => b.count - a.count || b.sum - a.sum); };
  const total = (l) => ({ count: l.length, sum: l.reduce((a, c) => a + num(c.amount), 0) }), of = (k) => total(all.filter((c) => certState(c, today) === k));
  // Получатели, у которых съёмка уже прошла: кто пришёл впервые и кто потом вернулся за обычной съёмкой.
  const came = new Map(), live = alive(d.shoots).filter((s) => !s.cancelled && s.date);
  for (const c of all) { const s = certShoot(d, c); if (s && !s.cancelled && s.date && s.date <= today && s.clientId !== c.buyerId && (!came.has(s.clientId) || came.get(s.clientId) > s.date)) came.set(s.clientId, s.date); }
  const people = [...came].map(([id, date]) => ({ id, fresh: !live.some((s) => s.clientId === id && s.date < date), back: live.some((s) => s.clientId === id && s.date > date && !paidByCert(s)) }));
  return { all: total(all), active: of('active'), used: of('used'), expired: of('expired'), types: group((c) => c.typeId || ''), buyers: group((c) => c.buyerId, (id) => unknown(d, id)), came: people.length, fresh: people.filter((x) => x.fresh).length, back: people.filter((x) => x.back) };
}
// Деньги клиента: что внёс сам. Съёмка по чужому сертификату сюда не входит, купленный сертификат входит.
export const ownPaid = (s) => { const m = moneyOf(s); return m.paid - m.cert; };
// Поводы написать покупателю: спасибо после съёмки и новый сертификат через год.
export function certMessages(d, today) {
  const out = [];
  for (const c of alive(d.certs)) {
    const b = byId(d.clients, c.buyerId), s = certShoot(d, c); if (!b || b.deleted || unknown(d, b.id)) continue;
    const ago = s && s.date ? daysBetween(s.date, today) : -1, age = c.soldOn ? daysBetween(c.soldOn, today) : 0;
    if (s && !s.cancelled && atLeast(s, 'shot') && ago >= 0 && ago <= 14 && s.clientId !== b.id && !c.thankedOn) out.push({ cert: c, client: b, field: 'thankedOn', title: 'Поблагодарить за подаренный сертификат', text: `${b.name}, здравствуйте! Съёмка по вашему сертификату прошла, фото уже в работе. Спасибо за такой подарок! Приходите на съёмку и вы.` });
    if (age >= 351 && age <= 395 && !c.againOn && !alive(d.certs).some((x) => x.buyerId === b.id && x.soldOn > c.soldOn)) out.push({ cert: c, client: b, field: 'againOn', title: 'Год назад был куплен сертификат, предложи новый', text: `${b.name}, здравствуйте! Почти год назад вы подарили сертификат на съёмку. Если снова нужен подарок, могу оформить новый.` });
  }
  return out;
}
