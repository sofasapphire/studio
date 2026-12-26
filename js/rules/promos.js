// Акции и поводы написать. trigger: birthday — перед днём рождения, after — через afterDays после съёмки вида typeId, manual — вручную.
import { callName } from './scripts.js';
import { alive, byId, withDefaults } from './records.js';
import { addDays, daysBetween, days, fmtDate } from './dates.js';
import { atLeast } from './stages.js';
const PROMOS = [
  { id: 'pr-birthday', order: 1, on: true, name: 'День рождения', trigger: 'birthday', beforeDays: 7, percent: 10, gift: '',
    text: '{имя}, с наступающим днём рождения! Пусть год будет тёплым и ярким. Дарю вам скидку {процент} на любую съёмку, она действует месяц. Захочется новых кадров, просто напишите.' },
  { id: 'pr-wedding', order: 2, on: true, name: 'Годовщина свадьбы', trigger: 'after', typeId: 'svadby', afterDays: 351, percent: 10, gift: '',
    text: '{имя}, скоро годовщина вашей свадьбы, поздравляю! Предлагаю небольшую прогулку-съёмку вдвоём, для вас скидка {процент}. Подобрать дату?' },
  { id: 'pr-baby', order: 3, on: true, name: 'После съёмки беременности', trigger: 'after', typeId: 'beremennost', afterDays: 150, percent: 10, gift: '',
    text: '{имя}, здравствуйте! Как вы, как малыш? Если захочется первых семейных кадров, для вас скидка {процент}. Снимать можно дома, в спокойном темпе.' },
  { id: 'pr-family', order: 4, on: true, name: 'Год после семейной съёмки', trigger: 'after', typeId: 'semya', afterDays: 351, percent: 5, gift: '',
    text: '{имя}, здравствуйте! Прошёл почти год с нашей семейной съёмки, дети наверняка подросли. Повторим? Для вас скидка {процент}.' },
  { id: 'pr-friend', order: 5, on: true, name: 'Приведи друга', trigger: 'manual', percent: 10, gift: 'Обоим: и вам, и другу',
    text: '{имя}, спасибо, что рекомендуете меня! Когда друг закажет съёмку, вы оба получите скидку {процент}: друг сразу, а вы на следующую съёмку.' },
];
const WINDOW = 14, AGAIN = 300; // сколько дней повод актуален и через сколько можно повторить
export const promosOf = (d) => withDefaults(PROMOS, d.promos);
export const TRIGGERS = [['birthday', 'Перед днём рождения'], ['after', 'Через время после съёмки'], ['manual', 'Отправляю вручную']];
export const fillPromo = (p, client, who) => (client && !callName(who || client.name) ? (p.text || '').replace(/^\{имя\},\s*(\S)/i, (m, x) => x.toUpperCase()) : p.text || '').replace(/\{имя\}/gi, client ? callName(who || client.name) : '…').replace(/\{процент\}/gi, `${p.percent || 0}%`).replace(/\{подарок\}/gi, p.gift || '');
export function nextBirthday(iso, today) {
  const md = iso.slice(5) === '02-29' ? '02-28' : iso.slice(5), y = Number(today.slice(0, 4)), now = `${y}-${md}`;
  return now >= today ? now : `${y + 1}-${md}`;
}
// Дни рождения из карточки и у каждого человека внутри пары или семьи.
export const birthdaysOf = (clients) => clients.flatMap((c) => [...(c.birthday ? [{ c, who: '', birthday: c.birthday }] : []), ...(c.people || []).filter((p) => p.birthday).map((p) => ({ c, who: p.name, birthday: p.birthday }))]);
export function promosDue(d, today) {
  const out = [], clients = alive(d.clients).filter((c) => !c.noPromo);
  const add = (promo, client, why, who = '') => { const key = promo.id + (who ? ':' + who : ''), sent = (client.promoSent || {})[key]; if (!(sent && daysBetween(sent, today) < AGAIN)) out.push({ promo, client, why, who, key }); };
  let birthdays = false;
  for (const p of promosOf(d)) {
    if (!p.on) continue;
    if (p.trigger === 'birthday') {
      birthdays = true;
      for (const { c, who, birthday } of birthdaysOf(clients)) { const day = nextBirthday(birthday, today), left = daysBetween(today, day); if (left <= (Number(p.beforeDays) || 0)) add(p, c, `${who ? who + ', ' : ''}${left ? `${fmtDate(day)}, через ${days(left)}` : 'сегодня'}`, who); }
    }
    if (p.trigger === 'after' && Number(p.afterDays)) for (const s of alive(d.shoots)) {
      if (s.cancelled || !s.date || !atLeast(s, 'shot') || (p.typeId && s.typeId !== p.typeId)) continue;
      const late = daysBetween(addDays(s.date, Number(p.afterDays)), today), c = byId(clients, s.clientId);
      if (c && late >= 0 && late <= WINDOW && !out.some((x) => x.promo.id === p.id && x.client.id === c.id)) add(p, c, `съёмка была ${fmtDate(s.date, { day: 'numeric', month: 'long', year: 'numeric' })}`);
    }
  }
  if (!birthdays) for (const c of clients) if (c.birthday && nextBirthday(c.birthday, today) === today) out.push({ promo: { id: '', name: 'День рождения', text: '' }, client: c, why: 'сегодня', who: '', key: '' });
  return out;
}
