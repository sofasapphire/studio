import { html, head, field, select, icon, empty, contacts, safeUrl } from '../../core/ui.js';
import { clientField } from '../../core/people.js';
import { certState, todayISO, alive, typesOf, byId, STAGES, stageOf, stageIndex, moneyOf, loyaltyOf, settingsOf, deadlineOf, fmtDate, scriptsFor, fillScript, SCRIPT_STAGES, plural } from '../../rules/index.js';

export const typeColor = (d, id) => (byId(d.types, id) || {}).color || '#74718a';
export function shootCard(d, s) {
  const c = byId(d.clients, s.clientId), t = byId(d.types, s.typeId);
  return html`<a class="card shoot" href="#/shoot/${s.id}" style="--c:${typeColor(d, s.typeId)}">
    <b>${c ? c.name : 'Без клиента'}</b><span class="pct">${s.cancelled ? 'Отмена' : stageOf(s).pct + '%'}</span>
    <span class="sub">${[t && t.name, s.date ? fmtDate(s.date) : 'Без даты', s.time, s.place].filter(Boolean).join(' · ')}</span>
    <i class="bar"><i style="width:${s.cancelled ? 0 : stageOf(s).pct}%"></i></i></a>`;
}
export function listView(d, _, q) {
  const f = q.get('f') || 'active';
  const list = alive(d.shoots).filter((s) => (f === 'cancelled' ? s.cancelled : !s.cancelled && (f === 'done' ? s.stage === 'done' : s.stage !== 'done')))
    .sort((a, b) => (f === 'active' ? 1 : -1) * ((a.date || '9999') < (b.date || '9999') ? -1 : 1));
  return html`${head('Все съёмки', '', '#/calendar')}
    <div class="seg">${[['active', 'В работе'], ['done', 'Готовые'], ['cancelled', 'Отменённые']].map(([k, t]) => html`<a href="#/shoots?f=${k}" class="${k === f ? 'on' : ''}">${t}</a>`)}</div>
    ${list.length ? html`<div class="list">${list.map((s) => shootCard(d, s))}</div>` : empty('Здесь пока пусто.')}`;
}
export function shootView(d, id) {
  const s = byId(d.shoots, id); if (!s) return html`${head('Съёмка', '', '#/calendar')}${empty('Съёмка не найдена.')}`;
  const st = settingsOf(d), c = byId(d.clients, s.clientId), t = byId(d.types, s.typeId), p = byId(d.packages, s.packageId), m = moneyOf(s), i = stageIndex(s.stage);
  const certs = alive(d.certs).filter((x) => certState(x, todayISO()) === 'active');
  const next = STAGES[i + 1], cur = st.currency;
  return html`${head(c ? c.name : 'Съёмка', html`<a class="link" href="#/shoot/${id}/edit">Изменить</a>`, '#/calendar')}
  <section class="panel" style="--c:${typeColor(d, s.typeId)}">
    <p class="lead">${s.date ? fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Дата не выбрана'}${s.time ? ', ' + s.time : ''}</p>
    <p class="sub">${[t && t.name, p && p.name, s.hours && s.hours + ' ч', s.place].filter(Boolean).join(' · ')}</p>
    <div class="chips">${c ? html`<a class="chip" href="#/client/${c.id}">Карточка клиента</a>` : ''}${contacts(c).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}</div>
  </section>
  <section class="panel"><div class="row"><h2>${s.cancelled ? 'Отменена' : 'Готовность'}</h2><b class="big">${stageOf(s).pct}%</b></div>
    <div class="steps">${STAGES.map((x, n) => html`<button data-act="stage" data-id="${id}" data-stage="${x.id}" class="${n <= i ? 'on' : ''} ${n === i ? 'cur' : ''}" aria-pressed="${n === i}">${x.name}</button>`)}</div>
    ${next && !s.cancelled ? html`<button class="btn" data-act="stage" data-id="${id}" data-stage="${next.id}">Отметить: ${next.name.toLowerCase()}</button>` : ''}
    ${s.date && i < stageIndex('delivered') ? html`<p class="sub">Отдать фото до ${fmtDate(deadlineOf(s, st))}</p>` : ''}
    ${s.gallery ? html`<p><a class="link" href="${safeUrl(s.gallery)}" target="_blank" rel="noopener">Открыть галерею</a>${s.galleryUntil ? html` <span class="sub">доступна до ${fmtDate(s.galleryUntil)}</span>` : ''}</p>` : ''}
    ${s.stage === 'delivered' && !s.galleryUntil ? html`<p class="sub">Чтобы пришло напоминание до закрытия ссылки, <a class="link" href="#/shoot/${id}/edit">укажи её срок</a>.</p>` : ''}
  </section>
  <section class="panel"><div class="row"><h2>Оплата</h2><b class="big">${m.pct}%</b></div>
    <i class="bar"><i style="width:${m.pct}%"></i></i>
    <dl><div><dt>Сумма${Number(s.discount) ? ` со скидкой ${Math.round(s.discount * 10) / 10}%` : ''}</dt><dd>${m.total} ${cur}</dd></div><div><dt>Оплачено</dt><dd>${m.paid} ${cur}</dd></div><div><dt>Осталось</dt><dd>${m.left} ${cur}</dd></div>
    ${(s.shares || []).map((x) => html`<div><dt>${x.who || 'Доля'}, ${x.percent}%</dt><dd>${Math.round(m.total * x.percent) / 100} ${cur}</dd></div>`)}
    ${m.shares ? html`<div><dt>Остаётся мне</dt><dd>${m.net} ${cur}</dd></div>` : ''}</dl>
    ${(s.payments || []).map((x) => html`<p class="row sub"><span>${fmtDate(x.date)}: ${x.amount} ${cur}${x.certId ? ', сертификат' : ''}</span><button class="link" data-act="unpay" data-id="${id}" data-pay="${x.id}">Убрать</button></p>`)}
    <form data-form="pay" data-id="${id}" class="inline"><input name="amount" type="number" inputmode="decimal" step="any" min="0.01" required aria-label="Сумма оплаты" placeholder="${!m.paid && m.total ? 'Предоплата ' + Math.round(m.total * st.prepayPercent / 100) : 'Сумма'}"><button class="btn small">Внести</button></form>
    ${certs.length ? html`<form data-form="pay-cert" data-id="${id}" class="inline">${select('Оплатить сертификатом', 'cert', '', certs.map((x) => [x.id, `${(byId(d.clients, x.buyerId) || {}).name || 'Сертификат'}${x.recipient ? ' для ' + x.recipient : ''}, ${x.amount || 0} ${cur}`]))}<button class="btn small ghost">Внести</button></form>` : ''}
  </section>
  <section class="panel"><h2>Написать клиенту</h2>${scriptPicker(d, s)}</section>
  <section class="panel"><div class="row"><h2>Обещания и дела</h2><a class="link" href="#/task/new?shoot=${id}&promise=1">Добавить</a></div>
    ${alive(d.tasks).filter((x) => x.shootId === id).map((x) => html`<p class="row"><a class="${x.done ? 'off' : ''}" href="#/task/${x.id}"><b>${x.title}</b></a><button class="link" data-act="task-done" data-id="${x.id}">${x.done ? 'Вернуть' : 'Готово'}</button></p>`)}</section>
  <section class="panel"><h2>Комментарии</h2>
    ${(s.comments || []).map((x) => html`<div class="note"><p>${x.text}</p><p class="row sub"><span>${fmtDate(x.date)}</span><button class="link" data-act="uncomment" data-id="${id}" data-com="${x.id}">Удалить</button></p></div>`)}
    <form data-form="comment" data-id="${id}"><textarea name="text" rows="2" required aria-label="Комментарий" placeholder="Пожелания, детали, что учесть"></textarea><button class="btn small">Добавить</button></form>
  </section>
  <p class="foot"><button class="link" data-act="cancel" data-id="${id}">${s.cancelled ? 'Вернуть съёмку' : 'Съёмка отменилась'}</button><button class="link danger" data-act="del" data-col="shoots" data-id="${id}" data-to="#/calendar">Удалить</button></p>`;
}
function scriptPicker(d, s) {
  const stage = { lead: 'first', booked: 'booking', prepaid: 'prep', shot: 'thanks', culled: 'thanks', edited: 'delivery', delivered: 'download', done: 'review' }[s.stage] || 'first';
  return html`<div class="scripts">${SCRIPT_STAGES.map(([k, name]) => {
    const list = scriptsFor(d, k, s.typeId); if (!list.length) return '';
    return html`<details ${k === stage ? 'open' : ''}><summary>${name}</summary>${list.map((x) => scriptBlock(x.title, fillScript(x.text, d, s)))}</details>`;
  })}</div>`;
}
export const scriptBlock = (title, text) => html`<article class="script"><h3>${title}</h3><p class="msg">${text}</p><button class="btn small ghost" data-act="copy">Скопировать</button></article>`;

export function shootForm(d, id, q) {
  const s = byId(d.shoots, id) || { typeId: q.get('type') || '', date: q.get('date') || '', clientId: q.get('client') || '', packageId: q.get('pack') || '' };
  const isNew = !s.id, st = settingsOf(d), c = byId(d.clients, s.clientId), p = byId(d.packages, s.packageId);
  if (isNew && p) Object.assign(s, { typeId: p.typeId, price: p.price, hours: p.hours });
  if (isNew && c) s.discount = loyaltyOf(d, c.id).percent || '';
  if (isNew && q.get('price')) Object.assign(s, { price: q.get('price'), discount: q.get('discount') === '0' ? '' : q.get('discount') });
  const share = (s.shares || [])[0] || {}, share2 = (s.shares || [])[1] || {};
  return html`${head(isNew ? 'Новая съёмка' : 'Изменить съёмку', '', isNew ? '#/calendar' : `#/shoot/${id}`)}
  <form data-form="shoot" data-id="${s.id || ''}" class="panel">
    ${clientField(d, 'Клиент', 'client', s.clientId, { required: true })}<p class="hint" id="client-hint"></p>
    <div class="two">${field('Дата', 'date', s.date, { type: 'date' })}${field('Время', 'time', s.time, { type: 'time' })}</div><p class="hint warn" id="date-hint" role="status"></p>
    ${select('Вид съёмки', 'typeId', s.typeId, [['', 'Выбрать'], ...typesOf(d).map((t) => [t.id, t.name])])}
    ${select('Пакет', 'packageId', s.packageId, [['', 'Без пакета'], ...alive(d.packages).map((x) => [x.id, `${x.name}${x.price ? `, ${x.price} ${st.currency}` : ''}`])])}
    ${field('Место', 'place', s.place)}
    <details ${isNew && !q.get('price') ? '' : 'open'}><summary>Цена и остальное</summary>
      <div class="two">${field(`Цена, ${st.currency}`, 'price', s.price, { type: 'number', mode: 'decimal', min: 0 })}${field('Часов', 'hours', s.hours, { type: 'number', mode: 'decimal', min: 0 })}</div>
      ${field('Скидка, %', 'discount', s.discount, { type: 'number', mode: 'decimal', min: 0 })}
      ${field('Отдать фото до', 'deadline', s.deadline, { type: 'date' })}<p class="hint">Если пусто, срок: ${st.deliveryDays} ${plural(st.deliveryDays, 'день', 'дня', 'дней')} после съёмки.</p>
      ${field('Ссылка на галерею', 'gallery', s.gallery, { mode: 'url', ph: 'Яндекс Диск, Google Drive' })}${field('Галерея доступна до', 'galleryUntil', s.galleryUntil, { type: 'date' })}
      <p class="hint">Доля от суммы: ассистенту, за рекомендацию, на налог.</p>
      <div class="two">${field('Кому', 'who1', share.who)}${field('Процент', 'per1', share.percent, { type: 'number', mode: 'decimal', min: 0 })}</div>
      <div class="two">${field('Кому', 'who2', share2.who)}${field('Процент', 'per2', share2.percent, { type: 'number', mode: 'decimal', min: 0 })}</div>
    </details><button class="btn">Сохранить</button></form>`;
}
