// Отзывы: { name — подпись, kind — вид съёмки текстом, text, date, onSite, clientId, shootId }. Если отзыв связан со съёмкой, клиент берётся из неё: съёмку могли перенести.
import { alive, byId } from './records.js';
export const reviewClient = (d, r) => { const s = r.shootId && byId(d.shoots, r.shootId); return (s && !s.deleted && s.clientId) || r.clientId || ''; };
export const reviewsOf = (d, clientId) => alive(d.reviews).filter((r) => reviewClient(d, r) === clientId).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
// Съёмка, о которой, скорее всего, отзыв: последняя прошедшая.
export const lastShoot = (d, clientId, today) => alive(d.shoots).filter((s) => s.clientId === clientId && !s.cancelled && s.stage !== 'lead' && s.date && s.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
