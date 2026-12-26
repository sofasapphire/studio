import { alive, byId } from './records.js';
import { settingsOf } from './settings.js';
import { atLeast } from './stages.js';
import { num } from './money.js';
import { addDays } from './dates.js';
import { certBonus } from './certs.js';

// Кто пришёл по рекомендации клиента: у пришедшего referredBy — id рекомендателя. came — съёмка уже была, тогда рекомендация идёт в скидку.
export const isReferral = (source) => /^рекоменд/i.test((source || '').trim());
export const referralsOf = (d, clientId) => (clientId ? alive(d.clients).filter((c) => c.referredBy === clientId && c.id !== clientId) : []).map((c) => ({ c, came: alive(d.shoots).some((s) => s.clientId === c.id && !s.cancelled && atLeast(s, 'shot')) }));
// Организациям в скидку идут только рекомендации: свои съёмки у них регулярные и скидку не дают.
// --- лояльность: снятые съёмки клиента, кроме текущей, плюс купленные сертификаты и пришедшие по рекомендации ---
export function loyaltyOf(d, clientId, exceptId) {
  const c = byId(d.clients, clientId);
  const past = alive(d.shoots).filter((s) => s.clientId === clientId && s.id !== exceptId && !s.cancelled && atLeast(s, 'shot'));
  const certs = certBonus(d, clientId), refs = referralsOf(d, clientId).filter((x) => x.came).length, count = past.length + certs + refs;
  const points = c && c.kind === 'org' ? refs : count, level = [...settingsOf(d).loyalty].sort((a, b) => a.from - b.from).filter((l) => points >= l.from).pop();
  const own = c && c.discount !== '' && c.discount != null;
  return { count, shoots: past.length, certs, refs, percent: own ? num(c.discount) : level ? num(level.percent) : 0, manual: own };
}

export const deadlineOf = (s, st) => s.deadline || (s.date ? addDays(s.date, num(st.deliveryDays)) : '');
