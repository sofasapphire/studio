import { tabs, html, head, field, select, icon, empty, contacts, safeUrl } from '../../core/ui.js';
import { clientField } from '../../core/people.js';
import { topRight } from '../today/view.js';
import { orgSelect, sourceSelect } from '../clients/view.js';
import { norm, atLeast, certState, todayISO, alive, typesOf, byId, STAGES, stageOf, stageIndex, moneyOf, loyaltyOf, settingsOf, deadlineOf, fmtDate, scriptsFor, fillScript, SCRIPT_STAGES, plural, SHOOT_COLOR, shootNote, clientKind, clashes, clashText } from '../../rules/index.js';

export function shootCard(d, s) {
  const c = byId(d.clients, s.clientId), t = byId(d.types, s.typeId);
  return html`<a class="card shoot" href="#/shoot/${s.id}" style="--c:${SHOOT_COLOR}">
    <b>${c ? c.name : 'Без клиента'}</b><span class="pct">${s.cancelled ? 'Отмена' : stageOf(s).pct + '%'}</span>
    <span class="sub">${[t && t.name, s.date ? fmtDate(s.date) : 'Без даты', s.time, s.place].filter(Boolean).join(' · ')}</span>
    <i class="bar"><i style="width:${s.cancelled ? 0 : stageOf(s).pct}%"></i></i></a>`;
}
// Список съёмок: вкладки, поиск и вид живут до закрытия приложения.
export const listFilter = { q: '', type: '', all: false };
const LISTS = [['future', 'Будущие'], ['past', 'Прошедшие'], ['all', 'Все'], ['archive', 'Отменённые']];
const inList = (s, k, today) => (k === 'archive' ? s.cancelled : !s.cancelled && (k === 'all' || (k === 'future') === ((!s.date || s.date >= today) && !atLeast(s, 'shot'))));
export function shootsList(d, tab) {
  const today = todayISO(), cur = settingsOf(d).currency, q = norm(listFilter.q), up = tab === 'future';
  const list = alive(d.shoots).filter((s) => inList(s, tab, today) && (!listFilter.type || s.typeId === listFilter.type)).filter((s) => { if (!q) return true; const c = byId(d.clients, s.clientId) || {}; return norm([c.name, c.phone, c.instagram, c.telegram, s.who, s.about, s.place, ...(s.comments || []).map((x) => x.text)].join(' ')).includes(q); })
    .sort((a, b) => (!a.date - !b.date) * (up ? 1 : -1) || ((a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1) * (up ? 1 : -1)));
  const show = listFilter.all ? list : list.slice(0, 60), months = new Map(); for (const s of show) { const k = s.date ? s.date.slice(0, 7) : ''; months.set(k, [...(months.get(k) || []), s]); }
  return html`${[...months].map(([k, l]) => { const sum = l.reduce((a, s) => a + moneyOf(s).total, 0); return html`<section class="mgroup"><div class="row"><h2>${k ? fmtDate(k + '-01', { month: 'long', year: 'numeric' }).replace(' г.', '') : 'Дата не выбрана'}</h2><span class="sub">${l.length} ${plural(l.length, 'съёмка', 'съёмки', 'съёмок')}${sum ? `, ${Math.round(sum).toLocaleString('ru-RU')} ${cur}` : ''}</span></div><div class="cards">${l.map((s) => bigCard(d, s, cur))}</div></section>`; })}
  ${list.length ? '' : empty(q || listFilter.type ? 'Ничего не нашлось.' : up ? 'Будущих съёмок пока нет.' : 'Здесь пока пусто.')}${list.length > show.length ? html`<button class="btn ghost" data-act="shoots-more">Показать ещё ${list.length - show.length}</button>` : ''}`;
}
function bigCard(d, s, cur) {
  const c = byId(d.clients, s.clientId) || {}, t = byId(d.types, s.typeId), m = moneyOf(s), blank = s.price === '' || s.price == null;
  return html`<a class="bigcard" href="#/shoot/${s.id}" style="--c:${SHOOT_COLOR}"><span class="row"><b>${c.name || 'Без клиента'}</b><em>${s.cancelled ? 'Отмена' : stageOf(s).name}</em></span><span class="tags">${t ? html`<i>${t.name}</i>` : ''}${s.who ? html`<i>${s.who}</i>` : ''}${s.hours ? html`<i>${s.hours} ч</i>` : ''}</span>${s.about ? html`<span class="sub what">${s.about}</span>` : ''}
    <dl><div><dt>${icon('cal')}Дата</dt><dd>${s.date ? fmtDate(s.date, { day: 'numeric', month: 'long', weekday: 'short' }) : 'не выбрана'}${s.time ? ', ' + s.time : ''}</dd></div>${s.place ? html`<div><dt>${icon('pin')}Место</dt><dd>${s.place}</dd></div>` : ''}</dl>
    <dl>${blank ? html`<div><dt>Сумма</dt><dd class="warn">не указана</dd></div>` : html`<div><dt>Сумма</dt><dd>${m.total} ${cur}</dd></div><div><dt>Оплачено</dt><dd class="good">${m.paid} ${cur}</dd></div>${m.left ? html`<div><dt>Осталось</dt><dd class="due">${m.left} ${cur}</dd></div>` : ''}`}</dl></a>`;
}
export function listView(d, _, q) {
  const today = todayISO(), f = q.get('f') || 'future', live = alive(d.shoots);
  return html`${head('Съёмки', html`${topRight()}<a class="btn small wide-only" href="#/shoot/new">Новая съёмка</a>`)}
  <div class="panel filter" data-shoots="${f}"><div class="cols">${field('Поиск', 'q', listFilter.q, { type: 'search', ph: 'Имя, телефон, место, комментарий' })}${select('Вид съёмки', 'type', listFilter.type, [['', 'все виды'], ...typesOf(d).map((t) => [t.id, t.name])])}</div></div>
  ${tabs(LISTS.map(([k, n]) => [k, n, `#/shoots?f=${k}`, live.filter((s) => inList(s, k, today)).length]), f)}
  <div id="shoots-list">${shootsList(d, f)}</div>`;
}
export function shootView(d, id) {
  const s = byId(d.shoots, id); if (!s) return html`${head('Съёмка', '', '#/calendar')}${empty('Съёмка не найдена.')}`;
  const st = settingsOf(d), c = byId(d.clients, s.clientId), t = byId(d.types, s.typeId), p = byId(d.packages, s.packageId), m = moneyOf(s), i = stageIndex(s.stage);
  const certs = alive(d.certs).filter((x) => certState(x, todayISO()) === 'active');
  const next = STAGES[i + 1], cur = st.currency, blank = s.price === '' || s.price == null, clash = !s.cancelled && s.date >= todayISO() ? clashes(d, s) : [];
  const payForms = html`<form data-form="pay" data-id="${id}" class="inline"><input name="amount" type="number" inputmode="decimal" step="any" min="0.01" required aria-label="Сумма оплаты" placeholder="${!m.paid && m.total ? 'Предоплата ' + Math.round(m.total * st.prepayPercent / 100) : 'Сумма'}"><button class="btn small">Внести</button></form>
    ${certs.length ? html`<details><summary>Оплатить сертификатом</summary><form data-form="pay-cert" data-id="${id}" class="inline">${select('Сертификат', 'cert', '', certs.map((x) => [x.id, `${(byId(d.clients, x.buyerId) || {}).name || 'Сертификат'}${x.recipient ? ' для ' + x.recipient : ''}, ${x.amount || 0} ${cur}`]))}<button class="btn small ghost">Внести</button></form></details>` : ''}`;
  return html`${head(c ? c.name : 'Съёмка', html`<a class="link" href="#/shoot/${id}/edit">Изменить</a>`, '#/shoots')}
  <div class="scols"><div><section class="panel" style="--c:${SHOOT_COLOR}">
    <p class="lead">${s.date ? fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', ...(s.date.slice(0, 4) !== todayISO().slice(0, 4) && { year: 'numeric' }) }) : 'Дата не выбрана'}${s.time ? ', ' + s.time : ''}</p>
    ${clash.length ? html`<p class="warn">Накладка по времени: ${clashText(clash)}</p>` : ''}<p class="sub">${[t && t.name, p && p.name, s.hours && s.hours + ' ч', s.place].filter(Boolean).join(' · ')}</p>
    <div class="chips">${c ? html`<a class="chip" href="#/client/${c.id}">Карточка клиента</a>` : ''}${contacts(c).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}</div>
    ${orgSelect(d, s.clientId, '') ? html`<form data-form="shoot-org" data-id="${id}" class="inline move-to">${orgSelect(d, s.clientId, c && clientKind(c) === 'org' ? 'В другую организацию' : 'В организацию')}<button class="btn small ghost">Перенести</button></form>` : ''}
  </section>
  <form data-form="shoot-about" data-id="${id}" class="panel"><div class="row"><h2>Что за съёмка</h2><span class="sub" data-saved role="status"></span></div>
    ${s.who ? html`<p class="lead">${s.who}</p>` : ''}<textarea name="about" rows="3" aria-label="Описание съёмки" placeholder="Например, 4 «Б» класс, выпускной, 25 детей">${s.about || ''}</textarea>${!s.about && shootNote(s) ? html`<p class="sub">Из комментариев: ${shootNote(s)}</p>` : ''}</form>
  <section class="panel"><div class="row"><h2>${s.cancelled ? 'Отменена' : 'Готовность'}</h2><b class="big">${stageOf(s).pct}%</b></div>
    <div class="steps">${STAGES.map((x, n) => html`<button data-act="stage" data-id="${id}" data-stage="${x.id}" class="${n <= i ? 'on' : ''} ${n === i ? 'cur' : ''}" aria-pressed="${n === i}">${x.name}</button>`)}</div>
    ${next && !s.cancelled ? html`<button class="btn" data-act="stage" data-id="${id}" data-stage="${next.id}">Отметить: ${next.name.toLowerCase()}</button>` : ''}
    ${s.date && i < stageIndex('delivered') ? html`<p class="sub">Отдать фото до ${fmtDate(deadlineOf(s, st))}</p>` : ''}
    ${s.gallery ? html`<p><a class="link" href="${safeUrl(s.gallery)}" target="_blank" rel="noopener">Открыть галерею</a>${s.galleryUntil ? html` <span class="sub">доступна до ${fmtDate(s.galleryUntil)}</span>` : ''}</p>` : ''}
    ${s.stage === 'delivered' && !s.galleryUntil ? html`<p class="sub">Чтобы пришло напоминание до закрытия ссылки, <a class="link" href="#/shoot/${id}/edit">укажи её срок</a>.</p>` : ''}
  </section>
  ${atLeast(s, 'shot') ? html`<p><a class="btn small ghost" href="#/review/new?shoot=${id}">Добавить отзыв</a></p>` : ''}
  </div><div><section class="panel"><div class="row"><h2>Оплата</h2>${blank ? '' : html`<b class="big">${m.pct}%</b>`}</div>
    ${blank ? '' : html`<i class="bar"><i style="width:${m.pct}%"></i></i>`}
    ${blank ? html`<p class="warn">Сумма не указана</p><form data-form="price" data-id="${id}" class="inline"><input name="price" type="number" inputmode="decimal" step="any" min="0" required aria-label="Стоимость съёмки" placeholder="Стоимость, ${cur}"><button class="btn small">Записать</button></form>` : ''}<dl>${blank ? '' : html`<div><dt>Сумма${Number(s.discount) ? ` со скидкой ${Math.round(s.discount * 10) / 10}%` : ''}</dt><dd>${m.total} ${cur}</dd></div><div><dt>Оплачено</dt><dd>${m.paid} ${cur}</dd></div><div><dt>Осталось</dt><dd>${m.left} ${cur}</dd></div>`}${blank && m.paid ? html`<div><dt>Оплачено</dt><dd>${m.paid} ${cur}</dd></div>` : ''}
    ${(s.shares || []).map((x) => html`<div><dt>${x.who || 'Доля'}, ${x.percent}%</dt><dd>${Math.round(m.total * x.percent) / 100} ${cur}</dd></div>`)}
    ${m.shares ? html`<div><dt>Остаётся мне</dt><dd>${m.net} ${cur}</dd></div>` : ''}</dl>
    ${(s.payments || []).map((x) => html`<p class="row sub"><span>${fmtDate(x.date)}: ${x.amount} ${cur}${x.certId ? html`, <a class="link" href="#/cert/${x.certId}">сертификат</a>${giver(d, x.certId, s.clientId)}` : ''}</span><button class="link" data-act="unpay" data-id="${id}" data-pay="${x.id}">Убрать</button></p>`)}
    ${(m.total && !m.left) || (blank && atLeast(s, 'shot')) ? html`<details><summary>Добавить оплату</summary>${payForms}</details>` : payForms}
  </section>
  <section class="panel"><div class="row"><h2>Обещания и дела</h2><a class="link" href="#/task/new?shoot=${id}&promise=1">Добавить</a></div>
    ${alive(d.tasks).filter((x) => x.shootId === id).map((x) => html`<p class="row"><a class="${x.done ? 'off' : ''}" href="#/task/${x.id}"><b>${x.title}</b></a><button class="link" data-act="task-done" data-id="${x.id}">${x.done ? 'Вернуть' : 'Готово'}</button></p>`)}</section>
  <section class="panel"><h2>Комментарии</h2>
    ${(s.comments || []).map((x) => html`<div class="note"><p>${x.text}</p><p class="row sub"><span>${fmtDate(x.date)}</span><button class="link" data-act="uncomment" data-id="${id}" data-com="${x.id}">Удалить</button></p></div>`)}
    <form data-form="comment" data-id="${id}"><textarea name="text" rows="2" required aria-label="Комментарий" placeholder="Пожелания, детали, что учесть"></textarea><button class="btn small">Добавить</button></form>
  </section>
  </div><div><section class="panel"><h2>Написать клиенту</h2>${scriptPicker(d, s)}</section></div></div>
  <p class="foot"><button class="link" data-act="cancel" data-id="${id}">${s.cancelled ? 'Вернуть съёмку' : 'Съёмка отменилась'}</button><button class="link danger" data-act="del" data-col="shoots" data-id="${id}" data-to="#/calendar">Удалить</button></p>`;
}
const giver = (d, certId, clientId) => { const c = byId(d.certs, certId), b = c && c.buyerId !== clientId && byId(d.clients, c.buyerId); return b ? `, подарок от: ${b.name}` : ''; };
function scriptPicker(d, s) {
  const stage = { lead: 'first', booked: 'booking', prepaid: 'prep', shot: 'thanks', culled: 'thanks', edited: 'delivery', delivered: 'download', done: 'review' }[s.stage] || 'first';
  const all = SCRIPT_STAGES.map(([k, name]) => ({ k, name, list: scriptsFor(d, k, s.typeId) })).filter((x) => x.list.length), blocks = (x) => x.list.map((t) => scriptBlock(t.title, fillScript(t.text, d, s))), now = all.find((x) => x.k === stage), rest = all.filter((x) => x !== now);
  // Сразу виден текст для нынешнего этапа, остальные под одной строкой.
  return html`<div class="scripts">${now ? blocks(now) : ''}${rest.length ? html`<details><summary>Другие тексты: ${rest.length}</summary>${rest.map((x) => html`<details class="sub-text"><summary>${x.name}</summary>${blocks(x)}</details>`)}</details>` : ''}</div>`;
}
export const scriptBlock = (title, text) => html`<article class="script"><h3>${title}</h3><p class="msg">${text}</p><button class="btn small ghost" data-act="copy">Скопировать</button></article>`;

export function shootForm(d, id, q) {
  const s = byId(d.shoots, id) || { typeId: q.get('type') || '', date: q.get('date') || '', time: q.get('time') || '', clientId: q.get('client') || '', packageId: q.get('pack') || '' };
  const isNew = !s.id, st = settingsOf(d), c = byId(d.clients, s.clientId), p = byId(d.packages, s.packageId);
  if (isNew && p) Object.assign(s, { typeId: p.typeId, price: p.price, hours: p.hours });
  if (isNew && c) s.discount = loyaltyOf(d, c.id).percent || '';
  // Запись по сертификату: вид, пакет, цена и клиент берутся из него, скидка не нужна.
  const cert = isNew && byId(d.certs, q.get('cert')), pack = cert && byId(d.packages, cert.packageId);
  if (cert) Object.assign(s, { clientId: cert.recipientId || '', typeId: cert.typeId || (pack && pack.typeId) || '', packageId: cert.packageId || '', price: cert.amount, hours: pack ? pack.hours : cert.hours || '', discount: '' });
  if (isNew && q.get('price')) Object.assign(s, { price: q.get('price'), discount: q.get('discount') === '0' ? '' : q.get('discount') });
  const share = (s.shares || [])[0] || {}, share2 = (s.shares || [])[1] || {}, more = q.get('price') || (!isNew && (s.discount || s.deadline || s.gallery || s.galleryUntil || (s.shares || []).length));
  return html`${head(isNew ? 'Новая съёмка' : 'Изменить съёмку', '', isNew ? '#/calendar' : `#/shoot/${id}`)}
  <form data-form="shoot" data-id="${s.id || ''}" class="panel">${cert ? html`<input type="hidden" name="cert" value="${cert.id}"><p class="sub">По сертификату на ${cert.amount || 0} ${st.currency}${cert.buyerId ? `, подарок от: ${(byId(d.clients, cert.buyerId) || {}).name || ''}` : ''}. Укажи, кто пришёл.</p>` : ''}
    <div>${clientField(d, cert ? 'Кто пришёл' : 'Клиент', 'client', s.clientId, { required: true, text: cert ? cert.recipient : '' })}<p class="hint" id="client-hint"></p>${isNew ? html`<div id="new-client" data-ref="no" hidden><label class="field"><span>Новый клиент. Откуда пришёл?</span>${sourceSelect(d, '')}</label><div class="for-ref">${field('Кто посоветовал', 'referrer', '', { people: true, ph: 'Начни вводить имя' })}</div></div>` : ''}</div><input type="hidden" name="who" value="${s.who || ''}">
    <div><div class="two">${field('Дата', 'date', s.date, { type: 'date' })}${field('Время', 'time', s.time, { type: 'time' })}</div><p class="hint warn" id="date-hint" role="status"></p></div>
    ${select('Вид съёмки', 'typeId', s.typeId, [['', 'Выбрать'], ...typesOf(d).map((t) => [t.id, t.name])])}<input type="hidden" name="packageId" value="${s.packageId || ''}">
    <div class="two">${field('Часов', 'hours', s.hours, { type: 'number', mode: 'decimal', min: 0 })}${field(`Сумма, ${st.currency}`, 'price', s.price, { type: 'number', mode: 'decimal', min: 0 })}</div>
    ${field('Место', 'place', s.place)}${field('Что за съёмка', 'about', s.about, { area: true, rows: 3, ph: 'Например, 4 «Б» класс, выпускной, 25 детей' })}
    <details ${more ? 'open' : ''}><summary>Скидка, сроки, галерея, доли</summary><div class="dgrid">
      ${field('Скидка, %', 'discount', s.discount, { type: 'number', mode: 'decimal', min: 0 })}
      <div>${field('Отдать фото до', 'deadline', s.deadline, { type: 'date' })}<p class="hint">Если пусто, срок: ${st.deliveryDays} ${plural(st.deliveryDays, 'день', 'дня', 'дней')} после съёмки.</p></div>
      ${field('Ссылка на галерею', 'gallery', s.gallery, { mode: 'url', ph: 'Яндекс Диск, Google Drive' })}${field('Галерея доступна до', 'galleryUntil', s.galleryUntil, { type: 'date' })}
      <p class="hint">Доля от суммы: ассистенту, за рекомендацию, на налог.</p>
      <div class="two">${field('Кому', 'who1', share.who)}${field('Процент', 'per1', share.percent, { type: 'number', mode: 'decimal', min: 0 })}</div>
      <div class="two">${field('Кому', 'who2', share2.who)}${field('Процент', 'per2', share2.percent, { type: 'number', mode: 'decimal', min: 0 })}</div>
    </div></details><button class="btn">Сохранить</button></form>`;
}
