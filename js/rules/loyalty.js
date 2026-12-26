import { alive, byId } from './records.js';
import { settingsOf } from './settings.js';
import { atLeast } from './stages.js';
import { num } from './money.js';
import { addDays } from './dates.js';
import { certBonus } from './certs.js';

// Организациям скидка сама не начисляется: только личная из карточки.
// --- лояльность: снятые съёмки клиента, кроме текущей, плюс купленные сертификаты ---
export function loyaltyOf(d, clientId, exceptId) {
  const c = byId(d.clients, clientId);
  const past = alive(d.shoots).filter((s) => s.clientId === clientId && s.id !== exceptId && !s.cancelled && atLeast(s, 'shot'));
  const certs = certBonus(d, clientId), count = past.length + certs;
  const level = [...settingsOf(d).loyalty].sort((a, b) => a.from - b.from).filter((l) => count >= l.from).pop();
  const own = c && c.discount !== '' && c.discount != null;
  return { count, shoots: past.length, certs, percent: own ? num(c.discount) : level && !(c && c.kind === 'org') ? num(level.percent) : 0, manual: own };
}

export const deadlineOf = (s, st) => s.deadline || (s.date ? addDays(s.date, num(st.deliveryDays)) : '');
