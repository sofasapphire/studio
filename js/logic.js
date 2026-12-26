// Правила системы: этапы, деньги, лояльность, напоминания, подстановка в скрипты.
// Без обращений к браузеру: этот же файл использует бот в Telegram.

export const STAGES = [
  { id: 'lead', name: 'Заявка', pct: 0 },
  { id: 'booked', name: 'Бронь', pct: 15 },
  { id: 'prepaid', name: 'Предоплата', pct: 30 },
  { id: 'shot', name: 'Снято', pct: 45 },
  { id: 'culled', name: 'Отбор', pct: 60 },
  { id: 'edited', name: 'Обработано', pct: 80 },
  { id: 'delivered', name: 'Отдано', pct: 90 },
  { id: 'done', name: 'Скачано', pct: 100 },
];
export const stageIndex = (id) => STAGES.findIndex((s) => s.id === id);
export const stageOf = (s) => STAGES[stageIndex(s.stage)] || STAGES[0];
export const atLeast = (s, id) => stageIndex(s.stage) >= stageIndex(id);

export const DEFAULTS = {
  id: 'main', currency: 'BYN', prepayPercent: 30, deliveryDays: 10, deliveryWarn: 3,
  prepDays: 2, downloadAfter: 3, downloadRepeat: 7, reviewAfter: 3, leadAfter: 2, galleryWarn: 5,
  loyalty: [{ from: 1, percent: 5 }, { from: 3, percent: 10 }],
};
export const settingsOf = (d) => ({ ...DEFAULTS, ...((d.settings || []).find((x) => x.id === 'main') || {}) });

// --- даты: везде строки ГГГГ-ММ-ДД ---
export const todayISO = (tz) => new Date().toLocaleDateString('sv-SE', tz ? { timeZone: tz } : undefined);
const ms = (iso) => Date.parse(iso + 'T00:00:00Z');
export const addDays = (iso, n) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const fmtDate = (iso, opts = { day: 'numeric', month: 'long' }) =>
  iso ? new Date(ms(iso)).toLocaleDateString('ru-RU', { ...opts, timeZone: 'UTC' }) : '';
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
}
const days = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')}`;

export const alive = (list) => (list || []).filter((x) => !x.deleted);
export const typesOf = (d) => alive(d.types).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
export const byId = (list, id) => alive(list).find((x) => x.id === id);

// --- деньги ---
const num = (v) => Number(v) || 0;
const round = (v) => Math.round(v * 100) / 100;
export function moneyOf(s) {
  const total = round(num(s.price) * (1 - num(s.discount) / 100));
  const paid = round((s.payments || []).reduce((a, p) => a + num(p.amount), 0));
  const shares = round((s.shares || []).reduce((a, p) => a + (total * num(p.percent)) / 100, 0));
  return { total, paid, left: round(Math.max(0, total - paid)), shares, net: round(total - shares),
    pct: total ? Math.min(100, Math.round((paid / total) * 100)) : 0 };
}

// --- лояльность: считаем снятые съёмки клиента, кроме текущей ---
export function loyaltyOf(d, clientId, exceptId) {
  const c = byId(d.clients, clientId);
  const past = alive(d.shoots).filter((s) => s.clientId === clientId && s.id !== exceptId && !s.cancelled && atLeast(s, 'shot'));
  const level = [...settingsOf(d).loyalty].sort((a, b) => a.from - b.from).filter((l) => past.length >= l.from).pop();
  const own = c && c.discount !== '' && c.discount != null;
  return { count: past.length, percent: own ? num(c.discount) : level ? num(level.percent) : 0, manual: own };
}

export const deadlineOf = (s, st) => s.deadline || (s.date ? addDays(s.date, num(st.deliveryDays)) : '');

// --- напоминания ---
export function reminders(d, today) {
  const st = settingsOf(d), out = [];
  for (const s of alive(d.shoots)) {
    if (s.cancelled) continue;
    const c = byId(d.clients, s.clientId), name = c ? c.name : 'Без клиента';
    const add = (kind, level, title, extra = {}) => out.push({ kind, level, title, name, shootId: s.id, clientId: s.clientId, ...extra });
    const until = s.date ? daysBetween(today, s.date) : null;
    const shot = atLeast(s, 'shot'), delivered = atLeast(s, 'delivered');

    if (s.stage === 'lead' && (until === null || until >= 0) && daysBetween(s.contactedOn || s.createdOn || today, today) >= st.leadAfter)
      add('lead', 1, 'Заявка ждёт ответа, напиши ещё раз', { script: 'followup', done: 'contactedOn' });
    if (s.stage === 'booked' && until !== null && until >= 0 && num(st.prepayPercent) > 0 && moneyOf(s).total > 0 && !moneyOf(s).paid
        && daysBetween(s.prepayAskedOn || s.createdOn || today, today) >= st.leadAfter)
      add('prepay', 1, 'Нет предоплаты', { script: 'booking', done: 'prepayAskedOn' });
    if (!shot && s.stage !== 'lead' && until !== null) {
      if (until === 0) add('today', 3, `Съёмка сегодня${s.time ? ' в ' + s.time : ''}${s.place ? ', ' + s.place : ''}`);
      else if (until === 1) add('tomorrow', 2, `Съёмка завтра${s.time ? ' в ' + s.time : ''}${s.place ? ', ' + s.place : ''}`);
      if (until > 0 && until <= st.prepDays && !s.prepSentOn) add('prep', 2, 'Отправить памятку перед съёмкой', { script: 'prep', done: 'prepSentOn' });
    }
    if (!shot && s.stage !== 'lead' && until !== null && until < 0) add('mark', 2, 'Съёмка прошла, отметь этап «Снято»', { stage: 'shot' });
    if (shot && !delivered) {
      const left = daysBetween(today, deadlineOf(s, st) || today);
      if (left < 0) add('deliver', 3, `Отдать фото: просрочено на ${days(-left)}`, { script: 'delivery', stage: 'delivered' });
      else if (left <= st.deliveryWarn) add('deliver', left ? 2 : 3, left ? `Отдать фото: осталось ${days(left)}` : 'Отдать фото сегодня', { script: 'delivery', stage: 'delivered' });
    }
    if (s.stage === 'delivered') {
      const since = s.deliveredOn || today;
      const due = s.remindedOn ? addDays(s.remindedOn, num(st.downloadRepeat)) : addDays(since, num(st.downloadAfter));
      const gone = s.galleryUntil ? daysBetween(today, s.galleryUntil) : null;
      if (gone !== null && gone >= 0 && gone <= st.galleryWarn && s.remindedOn !== today)
        add('download', 3, `Галерея закроется ${gone ? 'через ' + days(gone) : 'сегодня'}, напомни скачать фото`, { script: 'download', done: 'remindedOn', stage: 'done' });
      else if (due <= today) add('download', 2, 'Напомнить скачать фото', { script: 'download', done: 'remindedOn', stage: 'done' });
    }
    if (delivered && moneyOf(s).left > 0) add('balance', 2, `Осталось доплатить ${moneyOf(s).left} ${st.currency}`);
    if (s.stage === 'done' && s.downloadedOn && !s.reviewAskedOn && daysBetween(s.downloadedOn, today) >= st.reviewAfter)
      add('review', 1, 'Попросить отзыв', { script: 'review', done: 'reviewAskedOn' });
  }
  for (const t of alive(d.tasks)) if (!t.done && t.date <= today)
    out.push({ kind: 'task', level: t.date < today ? 3 : 2, title: t.title + (t.time ? ` в ${t.time}` : ''), name: t.date < today ? `с ${fmtDate(t.date)}` : 'Моё дело', taskId: t.id });
  for (const c of alive(d.clients)) if (c.birthday && c.birthday.slice(5) === today.slice(5))
    out.push({ kind: 'birthday', level: 1, title: 'День рождения', name: c.name, clientId: c.id });
  return out.sort((a, b) => b.level - a.level);
}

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
    имя: c && c.name, дата: fmtDate(s.date), время: s.time, место: s.place, вид: t && t.name.toLowerCase(), пакет: p && p.name,
    часы: hours && `${hours} ${Number.isInteger(hours) ? plural(hours, 'час', 'часа', 'часов') : 'часа'}`, цена: cash(price.total),
    предоплата: cash(Math.round((price.total * num(st.prepayPercent)) / 100)), остаток: s.id ? `${price.left} ${st.currency}` : '',
    скидка: s.clientId ? `${loyaltyOf(d, s.clientId, s.id).percent}%` : '', ссылка: s.gallery, хранение: fmtDate(s.galleryUntil),
    срок: days(num(st.deliveryDays)), состав: p && p.includes,
  };
  return text.replace(/\{([а-яё]+)\}/gi, (m, k) => (k.toLowerCase() in v ? v[k.toLowerCase()] || '___' : m));
}

// --- объединение копий с двух устройств: побеждает более поздняя правка записи ---
export const COLLECTIONS = ['clients', 'shoots', 'packages', 'scripts', 'types', 'tasks', 'settings'];
export const emptyData = () => ({ v: 1, ...Object.fromEntries(COLLECTIONS.map((c) => [c, []])) });
export function merge(a, b) {
  const out = { v: 1 };
  for (const c of COLLECTIONS) {
    const map = new Map();
    for (const x of [...(a[c] || []), ...(b[c] || [])]) {
      const old = map.get(x.id);
      if (!old || (x.updatedAt || 0) > (old.updatedAt || 0)) map.set(x.id, x);
    }
    out[c] = [...map.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
  }
  return out;
}

// --- утреннее сообщение бота ---
export function digest(d, today) {
  const list = reminders(d, today);
  if (!list.length) return '';
  const icon = { 3: '🔴', 2: '🟣', 1: '⚪️' };
  return `Доброе утро! На ${fmtDate(today)}:\n\n` + list.map((r) => `${icon[r.level]} ${r.name}: ${r.title}`).join('\n');
}
