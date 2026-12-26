import { byId, withDefaults } from './records.js';
import { settingsOf } from './settings.js';
import { num, moneyOf } from './money.js';
import { loyaltyOf } from './loyalty.js';
import { fmtDate, days, plural } from './dates.js';

// --- скрипты ---
// [этап, название, подсказка]. BEFORE — путь до брони, остальное — после.
export const BEFORE = ['first', 'offer', 'doubts', 'followup', 'booking'];
export const SCRIPT_STAGES = [
  ['first', 'Приветствие и вопросы', 'Цель: узнать дату, место и детали. Чем быстрее ответ, тем лучше.'], ['offer', 'Стоимость', 'Когда ясно, что нужно. Называем формат, что входит и цену.'],
  ['doubts', 'Если сомневается', 'Клиент пишет «дорого», «подумаю» или просит скидку.'], ['followup', 'Если молчит', 'Через пару дней тишины, один раз и без давления.'],
  ['booking', 'Бронь и предоплата', 'Клиент согласен: закрепляем дату предоплатой.'], ['prep', 'Памятка перед съёмкой', 'За пару дней до съёмки.'],
  ['thanks', 'После съёмки', 'В тот же день или на следующий.'], ['delivery', 'Отдача фото', 'Когда галерея готова.'], ['download', 'Напомнить скачать', 'Пока ссылка ещё открыта.'], ['review', 'Попросить отзыв', 'Через несколько дней после отдачи фото.'],
  ['loyalty', 'Постоянным клиентам', 'Когда хочется позвать снова.'], ['other', 'Другое', 'Перенос, занятая дата и всё остальное.'],
];
// Стандартные тексты. Правка сохраняется под тем же id и заменяет стандартный. spare — показывать, только если для вида нет своего.
const SCRIPTS = [
  { id: 'd-first', spare: true, stage: 'first', typeId: '', title: 'Первый ответ', text: '{имя}, здравствуйте! Спасибо, что написали.\n\nРасскажите, пожалуйста, какая съёмка нужна, на какую дату и где. По ответам предложу формат и стоимость.' },
  { id: 'd-first-shkoly', stage: 'first', typeId: 'shkoly', title: 'Школы и сады', text: '{имя}, здравствуйте! Спасибо, что написали.\n\nРасскажите, пожалуйста:\n— какой класс или группа и сколько детей;\n— что нужно: портреты, общее фото, репортаж с праздника;\n— на какую дату смотрите и где будет съёмка.\n\nПосле этого пришлю стоимость.' },
  { id: 'd-offer', stage: 'offer', typeId: '', title: 'Стоимость', text: '{имя}, спасибо за ответы! Съёмка на {часы} стоит {цена}.\n\nДата закрепляется после предоплаты {предоплата}. Подходит такой вариант? Если да, проверю календарь и забронирую время.' },
  { id: 'd-doubt-price', stage: 'doubts', typeId: '', title: 'Дорого', text: 'Понимаю вас. В стоимость входит не только сама съёмка, но и подготовка, отбор и обработка фото.\n\nЕсли хочется уложиться в другую сумму, можно сократить время съёмки. Подскажите, на какой бюджет вы рассчитываете? Предложу подходящий вариант.' },
  { id: 'd-doubt-think', stage: 'doubts', typeId: '', title: 'Подумаю', text: 'Конечно, подумайте спокойно. Подскажите, что для вас важно решить: дата, место или стоимость? Отвечу на вопросы, чтобы было проще выбрать.\n\nДата остаётся свободной для всех, пока нет предоплаты.' },
  { id: 'd-doubt-sale', stage: 'doubts', typeId: '', title: 'Просит скидку', text: 'Скидка у меня действует для тех, кто приходит на съёмку снова. На первую съёмку могу предложить формат покороче, он выйдет дешевле. Рассказать?' },
];
// Как обратиться к клиенту: без пометки в скобках. «Выпускной, июнь» — название, а не имя, поэтому обращения нет.
export const callName = (name) => { const n = (name || '').replace(/\s*\([^)]*\)/g, '').trim(); return /[,\d]/.test(n) ? '' : n; };
const dropName = (text) => text.replace(/^\{имя\},\s*(\S)/i, (m, x) => x.toUpperCase());
export const scriptsOf = (d) => withDefaults(SCRIPTS, d.scripts);
export function scriptsFor(d, stage, typeId) {
  const fit = scriptsOf(d).filter((x) => (!stage || x.stage === stage) && (!x.typeId || x.typeId === typeId));
  return fit.filter((x) => !x.spare || !fit.some((y) => y.stage === x.stage && y.typeId)).sort((a, b) => (b.typeId ? 1 : 0) - (a.typeId ? 1 : 0));
}
// Сообщение с пакетом для клиента, которого ещё нет в системе: без имени, неизвестное в [скобках].
export function offerText(d, p) {
  const text = p.text || [p.name, p.includes, num(p.price) ? 'Стоимость: {цена}' : ''].filter(Boolean).join('\n\n');
  return fillScript(dropName(text), d, { typeId: p.typeId }, p, (k) => `[${k}]`);
}
// gap — что писать вместо неизвестного: на вкладке скриптов это [дата], в карточке съёмки ___.
export function fillScript(text, d, s, pack, gap = () => '___') {
  const st = settingsOf(d);
  s = s || {};
  const c = byId(d.clients, s.clientId), p = pack || byId(d.packages, s.packageId), t = byId(d.types, s.typeId || (p && p.typeId));
  const price = s.id ? moneyOf(s) : { total: p ? num(p.price) : 0, left: 0 };
  const cash = (v) => (v ? `${v} ${st.currency}` : '');
  const hours = num(s.hours) || (p && num(p.hours));
  const v = {
    имя: callName(s.who || (c && (c.kind === 'org' ? ((c.people || [])[0] || {}).name : c.name))), дата: fmtDate(s.date), время: s.time, место: s.place, вид: t && t.name.toLowerCase(), пакет: p && p.name,
    часы: hours && `${hours} ${Number.isInteger(hours) ? plural(hours, 'час', 'часа', 'часов') : 'часа'}`, цена: cash(price.total),
    предоплата: cash(Math.round((price.total * num(st.prepayPercent)) / 100)), остаток: s.id ? `${price.left} ${st.currency}` : '',
    скидка: s.clientId ? `${loyaltyOf(d, s.clientId, s.id).percent}%` : '', ссылка: s.gallery, хранение: fmtDate(s.galleryUntil),
    срок: days(num(st.deliveryDays)), состав: p && p.includes,
  };
  if (!v.имя && (c || s.who)) text = dropName(text);
  return text.replace(/\{([а-яё]+)\}/gi, (m, k) => (k.toLowerCase() in v ? v[k.toLowerCase()] || gap(k.toLowerCase()) : m));
}
