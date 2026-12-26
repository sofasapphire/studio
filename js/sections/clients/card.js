// Карточка клиента: сводка, контакты (правятся на месте и сохраняются сами), история, сертификаты, тексты.
import { html, head, empty, contacts } from '../../core/ui.js';
import { alive, byId, settingsOf, todayISO, fmtDate, days, daysBetween, nextBirthday, plural, loyaltyOf, moneyOf, ownPaid, clientKind, clientTypes, shootNote, recipientOf, certState, CERT_STATES, atLeast, stageOf, promosOf, fillPromo, scriptsFor, fillScript, SHOOT_COLOR, isReferral, referralsOf } from '../../rules/index.js';
import { scriptBlock } from '../shoots/view.js';
import { sourceSelect, pairSelect, orgSelect } from './view.js';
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
function contactPanel(d, c) {
  const alone = clientKind(c) === 'person';
  return html`<form data-form="client-quick" data-id="${c.id}" data-ref="${isReferral(c.source) ? 'yes' : 'no'}" class="panel quick"><div class="row"><h2>${clientKind(c) === 'org' ? 'Контакты организации' : 'Контакты'}</h2>${saved}</div>
    ${row('Телефон', 'phone', c.phone, '+375', 'tel')}${row('Instagram', 'instagram', c.instagram, '@ник или ссылка')}${row('Telegram', 'telegram', c.telegram, '@ник или ссылка')}${alone ? row('День рождения', 'birthday', c.birthday, '', 'date') : ''}<label class="crow"><span>Откуда</span>${sourceSelect(d, c.source)}</label>
    <div class="for-ref"><label class="crow"><span>Кто посоветовал</span><input name="referrer" value="${clientName(d, c.referredBy)}" list="people" placeholder="Имя из картотеки" autocomplete="off"></label>${peopleList(d)}<div class="acts" data-referrer>${refLink(d, c.referredBy)}</div></div>
    ${area('Описание', 'about', c.about, 'Чем запомнился клиент', 2)}${area('Заметки', 'note', c.note, 'Пожелания, детали, что учесть', 3)}</form>`;
}
// Карточка, которая на деле относится к организации: все её съёмки переходят туда.
const intoOrg = (d, c) => (orgSelect(d, c.id, '') ? html`<form data-form="client-org" data-id="${c.id}" class="panel"><h2>Отнести к организации</h2><p class="hint">Все съёмки этой карточки перейдут в организацию.</p><div class="inline">${orgSelect(d, c.id, 'Выбрать организацию')}<button class="btn small ghost">Перенести</button></div></form>` : '');
function peoplePanels(c, org) {
  // У организации поля ответственного видны сразу; человек появится в данных, как только вписано имя.
  const own = c.people || [], people = org && !own.length ? [{ id: `${c.id}-main` }] : own;
  return html`${people.map((p, i) => html`<form data-form="client-quick" data-id="${c.id}" data-person="${p.id}" class="panel quick"><div class="row"><h2>${org ? (i ? 'Ещё контактное лицо' : 'Ответственный человек') : 'Человек в карточке'}</h2>${saved}</div>
    ${row('Имя', 'name', p.name, 'Имя')}${row('Телефон', 'phone', p.phone, '+375', 'tel')}${row('Instagram', 'instagram', p.instagram, '@ник или ссылка')}${row('Telegram', 'nick', p.nick, '@ник или ссылка')}${row('День рождения', 'birthday', p.birthday, '', 'date')}${org ? '' : html`<button type="button" class="link" data-act="person-split" data-id="${c.id}" data-person="${p.id}">Завести отдельную карточку</button>`}</form>`)}
  ${people.length < MAX_PEOPLE && !org ? html`<button class="btn small ghost" data-act="person-add" data-id="${c.id}">Добавить человека: пара, семья</button>` : ''}`;
}
const history = (d, shoots, cur) => (shoots.length ? shoots.map((s) => { const m = moneyOf(s), blank = s.price === '' || s.price == null;
  return html`<a class="line" href="#/shoot/${s.id}" style="--c:${SHOOT_COLOR}"><time>${s.date ? fmtDate(s.date, { day: 'numeric', month: 'short' }) : 'Без даты'}<small>${s.date ? s.date.slice(0, 4) : ''}</small></time><span><b class="kindline"><i></i>${(byId(d.types, s.typeId) || { name: 'Вид не указан' }).name}</b><small>${[s.who, shootNote(s), s.place, s.cancelled ? 'Отменена' : atLeast(s, 'done') ? '' : stageOf(s).name, !blank && !s.cancelled && m.left ? `осталось оплатить ${cash(m.left)} ${cur}` : ''].filter(Boolean).join(' · ')}</small></span><em>${blank ? 'без суммы' : `${cash(m.total)} ${cur}`}</em></a>`; }) : empty('Съёмок ещё не было.'));
export function clientCard(d, id) {
  const c = byId(d.clients, id); if (!c) return html`${head('Клиент', '', '#/clients')}${empty('Клиент не найден.')}`;
  const today = todayISO(), st = settingsOf(d), cur = st.currency, l = loyaltyOf(d, id), org = clientKind(c) === 'org', shoots = alive(d.shoots).filter((s) => s.clientId === id).sort((a, b) => ((a.date || '9') < (b.date || '9') ? 1 : -1)), live = shoots.filter((s) => !s.cancelled);
  const certs = alive(d.certs).filter((x) => x.buyerId === id), gifts = alive(d.certs).filter((x) => x.buyerId !== id && recipientOf(d, x) === id), who = (cid) => (byId(d.clients, cid) || {}).name, tasks = alive(d.tasks).filter((x) => x.clientId === id && !x.done);
  const paid = shoots.reduce((a, s) => a + ownPaid(s), 0) + certs.reduce((a, x) => a + (Number(x.amount) || 0), 0), past = live.filter((s) => s.date && s.date <= today && s.stage !== 'lead'), coming = live.filter((s) => s.date > today), up = [...st.loyalty].sort((a, b) => a.from - b.from).find((x) => x.from > l.count);
  const refs = referralsOf(d, id), kinds = clientTypes(d, live), status = (x) => html`<span class="sub">${CERT_STATES[certState(x, today)]}</span>`;
  const word = (n) => `${n} ${plural(n, 'съёмка', 'съёмки', 'съёмок')}`;
  return html`${head(c.name, html`<a class="link" href="#/client/${id}/edit">Изменить</a><a class="btn small wide-only" href="#/shoot/new?client=${id}">Новая съёмка</a>`, org ? '#/orgs' : '#/clients')}
  <p class="date">${kinds || (live.length ? 'Вид съёмки не указан' : 'Съёмок ещё не было')}</p>
  <div class="stats summary"><div><b>${past.length}</b><span>${plural(past.length, 'съёмка', 'съёмки', 'съёмок')}</span></div><div><b>${cash(paid)}</b><span>оплачено, ${cur}</span></div><div><b>${l.percent}%</b><span>скидка</span></div><div><b>${short((past[0] || {}).date)}</b><span>последняя съёмка</span></div><div><b>${short((coming.at(-1) || {}).date)}</b><span>следующая съёмка</span></div></div>
  <div class="ccard"><div>${intoOrg(d, c)}${org ? html`${peoplePanels(c, org)}${contactPanel(d, c)}` : html`${contactPanel(d, c)}${peoplePanels(c, org)}${clientKind(c) === 'person' && pairSelect(d, '') ? html`<form data-form="client-into" data-id="${id}" class="panel"><h2>Добавить в пару</h2><p class="hint">Контакты и съёмки перейдут в выбранную карточку.</p>${pairSelect(d, 'Выбрать')}<button class="btn small ghost">Добавить</button></form>` : ''}`}</div>
  <div>${org ? orgBlock(d, c) : html`<a class="btn phone-only" href="#/shoot/new?client=${id}">Новая съёмка</a><section class="panel"><h2>История съёмок</h2>${history(d, shoots, cur)}</section>
    <section class="panel"><div class="row"><h2>Лояльность</h2><b class="big">${l.percent}%</b></div><p class="sub">${word(l.shoots)}${l.certs ? `, куплено сертификатов: ${l.certs}` : ''}${l.refs ? `, пришли по рекомендации: ${l.refs}` : ''}. ${l.manual ? 'Скидка задана вручную.' : up ? `До скидки ${up.percent}% осталось: ${up.from - l.count}. Считаются съёмки, купленные сертификаты и клиенты, пришедшие по рекомендации.` : 'Самый высокий уровень.'}</p><a class="link" href="#/calc?client=${id}">Посчитать скидку</a></section>`}
    ${refs.length ? html`<section class="panel"><h2>Пришли по рекомендации</h2>${refs.map((x) => html`<p class="row"><a class="link" href="#/client/${x.c.id}">${x.c.name}</a><span class="sub">${x.came ? 'съёмка была' : 'съёмки ещё не было'}</span></p>`)}<p class="hint">Рекомендация идёт в скидку, когда у клиента прошла съёмка.${org ? ` Скидка организации сейчас: ${l.percent}%.` : ''}</p></section>` : ''}
    <section class="panel"><div class="row"><h2>Сертификаты</h2><a class="link" href="#/cert/new?buyer=${id}">Продать</a></div>${certs.map((x) => { const to = recipientOf(d, x) === id ? 'себе' : who(recipientOf(d, x)) || x.recipient; return html`<p class="row"><a class="link" href="#/cert/${x.id}">Покупка, ${x.amount || 0} ${cur}${to === 'себе' ? ', себе' : to ? `, для: ${to}` : ''}</a>${status(x)}</p>`; })}${gifts.map((x) => html`<p class="row"><a class="link" href="#/cert/${x.id}">Подарок${who(x.buyerId) ? ` от: ${who(x.buyerId)}` : ''}, ${x.amount || 0} ${cur}</a>${status(x)}</p>`)}${certs.length || gifts.length ? '' : html`<p class="sub">Пока нет.</p>`}</section>
    <section class="panel"><div class="row"><h2>Обещания и дела</h2><a class="link" href="#/task/new?client=${id}&promise=1">Добавить</a></div>${tasks.map((x) => html`<p><a class="link" href="#/task/${x.id}">${x.title}</a></p>`)}${tasks.length ? '' : html`<p class="sub">Пока нет.</p>`}</section>
    <section class="panel"><div class="row"><h2>Написать</h2><a class="link" href="#/scripts?client=${id}">Скрипты по этапам</a></div>${promosOf(d).filter((p) => p.on && !c.noPromo && !org).map((p) => html`<details><summary>${p.name}${p.percent ? `, ${p.percent}%` : ''}</summary>${scriptBlock('', fillPromo(p, c))}</details>`)}${scriptsFor(d, 'loyalty').map((x) => html`<details><summary>${x.title}</summary>${scriptBlock('', fillScript(x.text, d, { clientId: id }))}</details>`)}</section></div></div>
  <p class="foot"><button class="link danger" data-act="del" data-col="clients" data-id="${id}" data-to="#/clients">Удалить клиента</button></p>`;
}
