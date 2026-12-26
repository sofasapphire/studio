// Карточка клиента: сводка, контакты (правятся на месте и сохраняются сами), история, сертификаты, тексты.
import { html, head, empty, contacts } from '../../core/ui.js';
import { alive, byId, settingsOf, todayISO, fmtDate, days, daysBetween, nextBirthday, plural, loyaltyOf, moneyOf, ownPaid, clientKind, clientTypes, shootNote, recipientOf, certState, CERT_STATES, atLeast, stageOf, promosOf, promosDue, reviewsOf, fillPromo, scriptsFor, fillScript, SHOOT_COLOR, isReferral, referralsOf } from '../../rules/index.js';
import { scriptBlock } from '../shoots/view.js';
import { sourceSelect, groupSelect } from './view.js';
import { clientName, peopleList } from '../../core/people.js';
import { orgBlock } from '../orgs/view.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU'), short = (iso) => (iso ? iso.split('-').reverse().join('.') : '—');
export const MAX_PEOPLE = 5;
// Кнопки рядом с полем: появляются, как только поле заполнено.
export function links(key, value) {
  if (!value) return '';
  if (key === 'birthday') { const left = daysBetween(todayISO(), nextBirthday(value, todayISO())); return html`<span class="sub">${left ? `через ${days(left)}` : 'сегодня'}</span>`; }
  return contacts({ [key === 'nick' ? 'telegram' : key]: value }).map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${{ Instagram: 'Открыть Instagram', Telegram: 'Открыть Telegram' }[n] || n}</a>`);
}
const row = (label, key, value, ph, type = 'text') => html`<label class="crow"><span>${label}</span><input name="${key}" type="${type}" value="${value || ''}" placeholder="${ph}" autocomplete="off"></label><div class="acts" data-link="${key}">${links(key, value)}</div>`;
const area = (label, key, value, ph, rows) => html`<label class="crow"><span>${label}</span><textarea name="${key}" rows="${rows}" placeholder="${ph}">${value || ''}</textarea></label>`;
const saved = html`<span class="sub" data-saved role="status"></span>`;
export const refLink = (d, id) => (clientName(d, id) ? html`<a class="chip" href="#/client/${id}">Открыть карточку</a>` : '');
// Общие контакты просим только у отдельного клиента. У пары и организации они есть у людей, здесь видно лишь уже вписанное и Instagram организации.
function contactPanel(d, c) {
  const kind = clientKind(c), org = kind === 'org', show = (k) => kind === 'person' || c[k] || (org && k === 'instagram');
  return html`<form data-form="client-quick" data-id="${c.id}" data-ref="${isReferral(c.source) ? 'yes' : 'no'}" class="panel quick"><div class="row"><h2>${{ org: 'Об организации', pair: 'Общее' }[kind] || 'Контакты'}</h2>${saved}</div>
    ${show('phone') ? row('Телефон', 'phone', c.phone, '+375', 'tel') : ''}${show('instagram') ? row('Instagram', 'instagram', c.instagram, '@ник или ссылка') : ''}${show('telegram') ? row('Telegram', 'telegram', c.telegram, '@ник или ссылка') : ''}${show('birthday') ? row('День рождения', 'birthday', c.birthday, '', 'date') : ''}<label class="crow"><span>Откуда</span>${sourceSelect(d, c.source)}</label>
    <div class="for-ref"><label class="crow"><span>Кто посоветовал</span><input name="referrer" value="${clientName(d, c.referredBy)}" list="people" placeholder="Имя из картотеки" autocomplete="off"></label>${peopleList(d)}<div class="acts" data-referrer>${refLink(d, c.referredBy)}</div></div>
    ${org ? area('Условия', 'terms', c.terms, 'Цена, как платят, что отдавать', 2) : ''}${c.about ? area('Описание', 'about', c.about, 'Чем запомнился клиент', 2) : ''}${area('Заметки', 'note', c.note, 'Чем запомнились, пожелания, что учесть', 3)}</form>`;
}
// Одно поле переноса: клиент уходит в пару или к организации, пара — к организации.
const movePanel = (d, c) => html`<form data-form="client-into" data-id="${c.id}" class="inline move-to">${groupSelect(d, clientKind(c) === 'person' ? 'В организацию или пару' : 'В организацию', clientKind(c) === 'person' ? ['pair', 'org'] : ['org'], c.id, true)}<input name="title" aria-label="Название организации" placeholder="Название организации" autocomplete="off"><button class="btn small ghost">Перенести</button></form>`;
function peoplePanels(c, kind) {
  // Поля ответственного и двух людей пары видны сразу; человек появится в данных, как только что-то вписано.
  const org = kind === 'org', own = c.people || [], names = /^(\S+) и (\S+)$/.exec(c.name || '') || [], free = [1, 2].map((n) => ({ id: `${c.id}-p${n}`, name: own.length ? '' : names[n], blank: true })).filter((p) => !own.some((x) => x.id === p.id));
  const people = org && !own.length ? [{ id: `${c.id}-main`, blank: true }] : kind === 'pair' ? [...own, ...free.slice(0, Math.max(0, 2 - own.length))] : own;
  return html`${people.map((p, i) => html`<form data-form="client-quick" data-id="${c.id}" data-person="${p.id}" class="panel quick"><div class="row"><h2>${org ? (i ? 'Ещё контактное лицо' : 'Ответственный человек') : p.name || (i ? 'Второй человек' : 'Первый человек')}</h2>${saved}</div>
    ${row('Имя', 'name', p.name, 'Имя')}${row('Телефон', 'phone', p.phone, '+375', 'tel')}${row('Instagram', 'instagram', p.instagram, '@ник или ссылка')}${row('Telegram', 'nick', p.nick, '@ник или ссылка')}${row('День рождения', 'birthday', p.birthday, '', 'date')}${org || p.blank ? '' : html`<button type="button" class="link" data-act="person-split" data-id="${c.id}" data-person="${p.id}">Завести отдельную карточку</button>`}</form>`)}`;
}
const addPerson = (c) => (clientKind(c) === 'pair' && (c.people || []).length > 1 && c.people.length < MAX_PEOPLE ? html`<button class="btn small ghost" data-act="person-add" data-id="${c.id}">Добавить человека: семья</button>` : '');
const history = (d, shoots, cur) => (shoots.length ? shoots.map((s) => { const m = moneyOf(s), blank = s.price === '' || s.price == null;
  return html`<a class="line" href="#/shoot/${s.id}" style="--c:${SHOOT_COLOR}"><time>${s.date ? fmtDate(s.date, { day: 'numeric', month: 'short' }) : 'Без даты'}<small>${s.date ? s.date.slice(0, 4) : ''}</small></time><span><b class="kindline"><i></i>${(byId(d.types, s.typeId) || { name: 'Вид не указан' }).name}</b><small>${[s.who, shootNote(s), s.place, s.cancelled ? 'Отменена' : atLeast(s, 'done') ? '' : stageOf(s).name, !blank && !s.cancelled && m.left ? `осталось оплатить ${cash(m.left)} ${cur}` : ''].filter(Boolean).join(' · ')}</small></span><em>${blank ? 'без суммы' : `${cash(m.total)} ${cur}`}</em></a>`; }) : empty('Съёмок ещё не было.'));
export function clientCard(d, id) {
  const c = byId(d.clients, id); if (!c) return html`${head('Клиент', '', '#/clients')}${empty('Клиент не найден.')}`;
  const today = todayISO(), st = settingsOf(d), cur = st.currency, l = loyaltyOf(d, id), kind = clientKind(c), org = kind === 'org', shoots = alive(d.shoots).filter((s) => s.clientId === id).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1)), live = shoots.filter((s) => !s.cancelled);
  const certs = alive(d.certs).filter((x) => x.buyerId === id), gifts = alive(d.certs).filter((x) => x.buyerId !== id && recipientOf(d, x) === id), who = (cid) => (byId(d.clients, cid) || {}).name, tasks = alive(d.tasks).filter((x) => x.clientId === id && !x.done);
  const paid = shoots.reduce((a, s) => a + ownPaid(s), 0) + certs.reduce((a, x) => a + (Number(x.amount) || 0), 0), past = live.filter((s) => s.date && s.date <= today && s.stage !== 'lead'), coming = live.filter((s) => s.date > today), up = [...st.loyalty].sort((a, b) => a.from - b.from).find((x) => x.from > l.count);
  const refs = referralsOf(d, id), kinds = clientTypes(d, live), status = (x) => html`<span class="sub">${CERT_STATES[certState(x, today)]}</span>`;
  const due = promosDue(d, today).filter((x) => x.promo.id && x.client.id === id), texts = [...promosOf(d).filter((p) => p.on && !c.noPromo && !org).map((p) => [`${p.name}${p.percent ? `, ${p.percent}%` : ''}`, fillPromo(p, c)]), ...scriptsFor(d, 'loyalty').map((x) => [x.title, fillScript(x.text, d, { clientId: id })])];
  const reviews = reviewsOf(d, id);
  const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
  return html`${head(c.name, html`<a class="link" href="#/client/${id}/edit">Изменить</a><a class="btn small wide-only" href="#/shoot/new?client=${id}">Новая съёмка</a>`, org ? '#/orgs' : '#/clients')}
  <p class="date">${kinds || (live.length ? 'Вид съёмки не указан' : 'Съёмок ещё не было')}</p>
  <div class="stats summary"><div><b>${past.length}</b><span>${plural(past.length, 'съёмка', 'съёмки', 'съёмок')}</span></div><div><b>${cash(paid)}</b><span>оплачено, ${cur}</span></div>${l.percent || !org ? html`<div><b>${l.percent}%</b><span>скидка</span></div>` : ''}</div>
  ${past.length || coming.length ? html`<p class="sub when">${[past.length && `Последняя съёмка ${short(past[0].date)}`, coming.length && `следующая ${short(coming.at(-1).date)}`].filter(Boolean).join(', ').replace(/^с/, 'С')}</p>` : ''}
  <div class="ccard is-${kind}"><div>${kind === 'person' ? html`${contactPanel(d, c)}${peoplePanels(c, kind)}` : html`${peoplePanels(c, kind)}${addPerson(c)}${contactPanel(d, c)}`}${org ? '' : movePanel(d, c)}</div>
  <div>${org ? orgBlock(d, c) : html`<a class="btn phone-only" href="#/shoot/new?client=${id}">Новая съёмка</a><section class="panel"><h2>История съёмок</h2>${history(d, shoots, cur)}</section>
    <section class="panel"><div class="row"><h2>Лояльность</h2><b class="big">${l.percent}%</b></div><p class="sub">${word(l.shoots)}${l.certs ? `, куплено сертификатов: ${l.certs}` : ''}${l.refs ? `, пришли по рекомендации: ${l.refs}` : ''}. ${l.manual ? 'Скидка задана вручную.' : up ? `До скидки ${up.percent}% осталось: ${up.from - l.count}. Считаются съёмки, купленные сертификаты и клиенты, пришедшие по рекомендации.` : 'Самый высокий уровень.'}</p><a class="link" href="#/calc?client=${id}">Посчитать скидку</a></section>`}
    ${refs.length ? html`<section class="panel"><h2>Пришли по рекомендации</h2>${refs.map((x) => html`<p class="row"><a class="link" href="#/client/${x.c.id}">${x.c.name}</a><span class="sub">${x.came ? 'съёмка была' : 'съёмки ещё не было'}</span></p>`)}<p class="hint">Рекомендация идёт в скидку, когда у клиента прошла съёмка.${org ? ` Скидка организации сейчас: ${l.percent}%.` : ''}</p></section>` : ''}
    <section class="panel" id="client-reviews"><div class="row"><h2>Отзывы</h2>${reviews.length ? html`<a class="link" href="#/reviews">Все отзывы</a>` : ''}</div>
      ${reviews.map((r) => html`<div class="note"><p class="msg">${r.text}</p><p class="row sub"><span>${[r.kind, r.date && short(r.date), r.onSite && 'на сайте'].filter(Boolean).join(' · ')}</span><a class="link" href="#/review/${r.id}?client=${id}">Изменить</a></p></div>`)}
      <form data-form="client-review" data-id="${id}"><textarea name="text" rows="2" required aria-label="Отзыв" placeholder="Вставь сюда отзыв клиента"></textarea><button class="btn small">Сохранить отзыв</button></form></section>
    <section class="panel"><div class="row"><h2>Сертификаты</h2><a class="link" href="#/cert/new?buyer=${id}">Продать</a></div>${certs.map((x) => { const to = recipientOf(d, x) === id ? 'себе' : who(recipientOf(d, x)) || x.recipient; return html`<p class="row"><a class="link" href="#/cert/${x.id}">Покупка, ${x.amount || 0} ${cur}${to === 'себе' ? ', себе' : to ? `, для: ${to}` : ''}</a>${status(x)}</p>`; })}${gifts.map((x) => html`<p class="row"><a class="link" href="#/cert/${x.id}">Подарок${who(x.buyerId) ? ` от: ${who(x.buyerId)}` : ''}, ${x.amount || 0} ${cur}</a>${status(x)}</p>`)}</section>
    <section class="panel"><div class="row"><h2>Обещания и дела</h2><a class="link" href="#/task/new?client=${id}&promise=1">Добавить</a></div>${tasks.map((x) => html`<p><a class="link" href="#/task/${x.id}">${x.title}</a></p>`)}</section>
    <section class="panel"><div class="row"><h2>Написать</h2><a class="link" href="#/scripts?client=${id}">Скрипты по этапам</a></div>${due.map((x) => html`<h3>${x.promo.name}: ${x.why}</h3>${scriptBlock('', fillPromo(x.promo, c, x.who))}`)}
      ${texts.length ? html`<details><summary>Тексты акций и скидок: ${texts.length}</summary>${texts.map(([name, text]) => html`<details class="sub-text"><summary>${name}</summary>${scriptBlock('', text)}</details>`)}</details>` : ''}</section></div></div>
  <p class="foot"><button class="link danger" data-act="del" data-col="clients" data-id="${id}" data-to="#/clients">Удалить карточку</button></p>`;
}
