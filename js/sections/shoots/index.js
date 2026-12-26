// Съёмки: карточка, форма, этапы, оплаты, комментарии.
import * as store from '../../core/store.js';
import { $, toast } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { resolveClient, findClient, findReferrer } from '../../core/people.js';
import { byId, alive, todayISO, stageIndex, loyaltyOf, plural, withName, clashes, clashText, isReferral, norm } from '../../rules/index.js';
import { listView, shootsList, listFilter, shootView, shootForm } from './view.js';
const shoot = (id) => byId(store.data.shoots, id);
// Описание сохраняется само через полсекунды после ввода.
const timers = new Map();
function saveAbout(f) {
  const { id } = f.dataset, about = f.about.value.trim(), mark = $('[data-saved]', f); mark.textContent = '';
  clearTimeout(timers.get(id)); timers.set(id, setTimeout(async () => { await store.save('shoots', { id, about }); mark.textContent = 'Сохранено'; }, 500));
}
const num = (v) => (v === '' || v == null ? '' : Number(v));
export async function setStage(id, stage) {
  const s = shoot(id), t = todayISO(), r = { id, stage };
  if (stageIndex(stage) >= stageIndex('delivered')) r.deliveredOn = s.deliveredOn || t; else Object.assign(r, { deliveredOn: '', remindedOn: '', endRemindedOn: '' });
  r.downloadedOn = stage === 'done' ? s.downloadedOn || t : '';
  await store.save('shoots', r);
}
async function addPayment(s, p) {
  await store.save('shoots', { id: s.id, payments: [...(s.payments || []), { id: store.uid(), date: todayISO(), ...p }] });
  if (['lead', 'booked'].includes(s.stage)) await setStage(s.id, 'prepaid');
}
// Сертификат закрывает съёмку, а тот, кто пришёл, записывается получателем.
async function useCert(id, certId) {
  const c = byId(store.data.certs, certId), s = shoot(id); if (!c || c.usedOn) throw new Error('Сертификат уже использован');
  await addPayment(s, { amount: Number(c.amount) || 0, certId }); await store.save('certs', { id: certId, usedOn: todayISO(), shootId: id, recipientId: s.clientId, ...(!c.typeId && { typeId: s.typeId }) }); toast('Сертификат использован');
}
// Подсказки в форме: занятая дата и скидка постоянного клиента.
function hints(f) {
  const d = store.data, day = f.date.value, others = alive(d.shoots).filter((s) => !s.cancelled && s.date === day && day && s.id !== f.dataset.id);
  const hit0 = clashes(d, { id: f.dataset.id, date: day, time: f.time.value, hours: f.hours.value }); $('#date-hint').textContent = hit0.length ? `Накладка по времени: ${clashText(hit0)}` : others.length ? `В этот день уже есть: ${others.map((s) => [(byId(d.clients, s.clientId) || {}).name, s.time].filter(Boolean).join(' в ')).join(', ')}` : '';
  const hit = findClient(d, f.client.value), c = hit.client, box = $('#new-client'); if (box) box.hidden = !norm(f.client.value) || !!c;
  const l = c && loyaltyOf(d, c.id, f.dataset.id);
  $('#client-hint').textContent = l && (l.count || l.percent) ? `Уже ${[l.shoots && `${l.shoots} ${plural(l.shoots, 'съёмка', 'съёмки', 'съёмок')}`, l.certs && `куплено сертификатов: ${l.certs}`, l.refs && `пришли по рекомендации: ${l.refs}`].filter(Boolean).join(', ') || 'есть своя скидка'}, скидка ${l.percent}%` : hit.inside && hit.inside.length ? `Такое имя есть в карточке «${hit.inside[0].name}». Если это тот же человек, выбери его из списка` : '';
  return l;
}
export default {
  routes: { shoots: listView, shoot: (d, id, q, mode) => (id === 'new' || mode === 'edit' ? shootForm(d, id, q) : shootView(d, id)) },
  nav: { shoot: 'shoots' },
  ready() { const f = $('[data-form=shoot]'); if (f) hints(f); },
  input(e, f) {
    const box = e.target.closest('[data-shoots]');
    if (box) { listFilter[e.target.name] = e.target.value; listFilter.all = false; $('#shoots-list').innerHTML = shootsList(store.data, box.dataset.shoots); return; }
    if (f && f.dataset.form === 'shoot-about') { saveAbout(f); return; }
    if (!f || f.dataset.form !== 'shoot') return;
    const l = hints(f), n = e.target.name;
    if (n === 'source') $('#new-client').dataset.ref = isReferral(e.target.value) ? 'yes' : 'no';
    if (n === 'client') f.who.value = findClient(store.data, f.client.value).person || '';
    if (n === 'client' && !f.dataset.id && !(f.cert && f.cert.value)) f.discount.value = l && l.percent ? l.percent : '';
    if (n === 'typeId') f.packageId.value = ''; // пакет приходит только из прайс-листа и сертификата и к другому виду не подходит
  },
  actions: {
    'shoots-more'() { listFilter.all = true; render(); },
    async stage(b) { await setStage(b.dataset.id, b.dataset.stage); render(); },
    async mark(b) { await store.save('shoots', { id: b.dataset.id, [b.dataset.field]: todayISO() }); render(); },
    async unpay(b) {
      const s = shoot(b.dataset.id), p = s.payments.find((x) => x.id === b.dataset.pay); if (!confirm('Убрать эту оплату?')) return;
      await store.save('shoots', { id: s.id, payments: s.payments.filter((x) => x !== p) });
      if (p.certId && byId(store.data.certs, p.certId)) await store.save('certs', { id: p.certId, usedOn: '', shootId: '', recipientId: '', thankedOn: '' });
      render();
    },
    async uncomment(b) { const s = shoot(b.dataset.id); if (confirm('Удалить комментарий?')) { await store.save('shoots', { id: s.id, comments: s.comments.filter((p) => p.id !== b.dataset.com) }); render(); } },
    async cancel(b) { const s = shoot(b.dataset.id); await store.save('shoots', { id: s.id, cancelled: !s.cancelled }); render(); },
  },
  forms: {
    async shoot(v, f) {
      const old = shoot(f.dataset.id), hit = clashes(store.data, { id: f.dataset.id, date: v.date, time: v.time, hours: v.hours }), moved = !old || old.date !== v.date || old.time !== v.time || String(old.hours ?? '') !== v.hours;
      if (hit.length && moved && !confirm(`В это время уже есть: ${clashText(hit)}. Всё равно сохранить?`)) return;
      const fresh = !old && !findClient(store.data, v.client).client, ref = fresh && isReferral(v.source) ? findReferrer(store.data, v.referrer, '', '') : { id: '' }; if (ref.error) throw new Error(`Кто посоветовал: ${ref.error}`);
      const clientId = await resolveClient(v.client, old && old.clientId); if (fresh && clientId && v.source) await store.save('clients', { id: clientId, source: v.source, referredBy: ref.id });
      const shares = [[v.who1, v.per1], [v.who2, v.per2]].filter(([, p]) => Number(p)).map(([who, percent]) => ({ who, percent: Number(percent) }));
      const r = { clientId, date: v.date, time: v.time, typeId: v.typeId, packageId: v.packageId, place: v.place, about: v.about.trim(), who: v.who.trim(), price: num(v.price), hours: num(v.hours), discount: num(v.discount), deadline: v.deadline, gallery: v.gallery.trim(), galleryUntil: v.galleryUntil, shares };
      if (old) { r.id = old.id; if (old.date !== v.date) r.prepSentOn = ''; if ((old.galleryUntil || '') !== v.galleryUntil) r.endRemindedOn = ''; } else Object.assign(r, { stage: 'lead', payments: [], comments: [] });
      const s = await store.save('shoots', r); if (!old && v.cert) await useCert(s.id, v.cert); go(`#/shoot/${s.id}`);
    },
    // Переходит только эта съёмка, её дела и сертификат. Название прежней карточки уходит в описание.
    async 'shoot-org'(v, f) {
      const { id } = f.dataset, s = shoot(id), from = byId(store.data.clients, s.clientId), to = byId(store.data.clients, v.org); if (!to) throw new Error('Выбери организацию');
      if (!confirm(`Перенести эту съёмку в «${to.name}»?${from ? ` Остальные съёмки останутся в «${from.name}».` : ''}`)) return;
      const box = $('[data-form=shoot-about]'); clearTimeout(timers.get(id)); const about = box ? box.about.value.trim() : s.about || '';
      await store.save('shoots', { id, clientId: to.id, about: withName(about, from && from.name) });
      for (const x of alive(store.data.tasks)) if (x.shootId === id && from && x.clientId === from.id) await store.save('tasks', { id: x.id, clientId: to.id });
      for (const x of alive(store.data.certs)) if (x.shootId === id && from && x.recipientId === from.id) await store.save('certs', { id: x.id, recipientId: to.id });
      render(); toast(`Съёмка теперь в «${to.name}»`);
    },
    'shoot-about'(v, f) { saveAbout(f); },
    async price(v, f) { await store.save('shoots', { id: f.dataset.id, price: num(v.price) }); render(); },
    async pay(v, f) { await addPayment(shoot(f.dataset.id), { amount: Number(v.amount) }); render(); },
    async 'pay-cert'(v, f) {
      if (v.cert) await useCert(f.dataset.id, v.cert); render();
    },
    async comment(v, f) { const s = shoot(f.dataset.id); await store.save('shoots', { id: s.id, comments: [...(s.comments || []), { id: store.uid(), date: todayISO(), text: v.text.trim() }] }); render(); },
  },
};
