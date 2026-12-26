// Сертификаты: { buyerId, recipient, amount, packageId, soldOn, validUntil, usedOn, shootId, note }.
export const CERT_WARN = 30; // за сколько дней до конца срока напоминать
export const certState = (c, today) => (c.usedOn ? 'used' : c.validUntil && c.validUntil < today ? 'expired' : 'active');
export const CERT_STATES = { active: 'Не использован', used: 'Использован', expired: 'Срок вышел' };
