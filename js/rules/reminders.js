import { alive, byId } from './records.js';
import { settingsOf } from './settings.js';
import { atLeast } from './stages.js';
import { num, moneyOf } from './money.js';
import { deadlineOf } from './loyalty.js';
import { addDays, daysBetween, days, fmtDate } from './dates.js';
import { kindOf } from './tasks.js';
import { certState, CERT_WARN, certMessages, recipientOf } from './certs.js';
import { rhythmOf, toWrite } from './orgs.js';
import { contentItems } from './content.js';
import { promosDue } from './promos.js';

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
      const gone = s.galleryUntil ? daysBetween(today, s.galleryUntil) : null;
      if (gone !== null && gone >= 0 && gone <= num(st.galleryWarn)) {
        if (!s.endRemindedOn) add('download', 3, `Ссылка на фото закроется ${gone ? 'через ' + days(gone) : 'сегодня'}, напомни скачать`, { script: 'download', scriptId: 's-down2', done: 'endRemindedOn', stage: 'done' });
      } else if (!s.remindedOn && !s.endRemindedOn && addDays(s.deliveredOn || today, num(st.downloadAfter)) <= today)
        add('download', 2, 'Напомнить скачать фото', { script: 'download', done: 'remindedOn', stage: 'done' });
    }
    if (delivered && moneyOf(s).left > 0) add('balance', 2, `Осталось доплатить ${moneyOf(s).left} ${st.currency}`);
    if (s.stage === 'done' && s.downloadedOn && !s.reviewAskedOn && daysBetween(s.downloadedOn, today) >= st.reviewAfter)
      add('review', 1, 'Попросить отзыв', { script: 'review', done: 'reviewAskedOn' });
  }
  for (const t of alive(d.tasks)) if (!t.done && t.date && t.date <= today) {
    const c = byId(d.clients, t.clientId);
    out.push({ kind: 'task', level: t.date < today ? 3 : 2, title: t.title + (t.time ? ` в ${t.time}` : ''), name: (c ? c.name : kindOf(t) === 'personal' ? 'Личное' : t.promise ? 'Обещание' : 'Моё дело') + (t.date < today ? `, с ${fmtDate(t.date)}` : ''), taskId: t.id });
  }
  for (const x of contentItems(d)) if (!x.done && x.date <= today) out.push({ kind: 'content', level: x.date < today ? 3 : 2, name: 'Instagram' + (x.date < today ? `, с ${fmtDate(x.date)}` : ''), title: x.title + (x.time ? ` в ${x.time}` : ''), postId: x.post.id });
  for (const c of alive(d.certs)) {
    const left = certState(c, today) === 'active' && c.validUntil ? daysBetween(today, c.validUntil) : null;
    if (left !== null && left <= CERT_WARN) out.push({ kind: 'cert', level: 1, certId: c.id, name: (byId(d.clients, recipientOf(d, c)) || {}).name || c.recipient || (byId(d.clients, c.buyerId) || {}).name || 'Сертификат', title: `Сертификат ${left ? 'закончится через ' + days(left) : 'заканчивается сегодня'}, предложи дату` });
  }
  for (const x of certMessages(d, today)) out.push({ kind: 'cert', level: 1, certId: x.cert.id, name: x.client.name, clientId: x.client.id, title: x.title, text: x.text, certField: x.field });
  for (const c of alive(d.clients)) if (c.kind === 'org') {
    const r = rhythmOf(d, c, today);
    if (r.state === 'late') out.push({ kind: 'org', level: 1, clientId: c.id, name: c.name, title: `Обычно снимаете раз в ${days(r.every)}, прошло ${days(r.since)}. Напиши им` });
  }
  const write = toWrite(d, today).late.length; if (write) out.push({ kind: 'write', level: 1, name: 'Постоянные клиенты', title: `Пора написать: ${write}` });
  for (const x of promosDue(d, today)) out.push({ kind: 'promo', level: 1, name: x.client.name, clientId: x.client.id, promoId: x.promo.id, title: `${x.promo.name}: ${x.why}` });
  return out.sort((a, b) => b.level - a.level);
}
