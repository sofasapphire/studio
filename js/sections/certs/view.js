import { html, head, field, select, empty, tabs } from '../../core/ui.js';
import { clientField, clientName } from '../../core/people.js';
import { alive, byId, certState, certStats, certGaps, certShoot, recipientOf, CERT_STATES, todayISO, certUntil, fmtDate, settingsOf, typesOf, num, norm } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const long = (iso) => fmtDate(iso, { day: 'numeric', month: 'short', year: 'numeric' }), cash = (v) => Math.round(v).toLocaleString('ru-RU');
const typeName = (d, id) => (byId(d.types, id) || {}).name || '';
export function certsView(d, _, q) {
  const today = todayISO(), cur = settingsOf(d).currency, f = CERT_STATES[q.get('f')] || q.get('f') === 'stats' ? q.get('f') : 'active', x = certStats(d, today), gaps = certGaps(d);
  const list = alive(d.certs).filter((c) => certState(c, today) === f).sort((a, b) => ((a.soldOn || '') < (b.soldOn || '') ? 1 : -1));
  const old = alive(d.shoots).filter((s) => !s.cancelled && num(s.price) && !(s.payments || []).some((p) => p.certId) && /сертификат/.test(norm(clientName(d, s.clientId))));
  return html`${head('Сертификаты', html`${topRight()}<a class="btn small" href="#/cert/new">Добавить</a>`)}
  <div class="stats"><div><b>${x.all.count}</b><span>продано, ${cash(x.all.sum)} ${cur}</span></div><div><b>${x.used.count}</b><span>использовано, ${cash(x.used.sum)} ${cur}</span></div><div><b>${x.active.count}</b><span>ждут съёмки, ${cash(x.active.sum)} ${cur}</span></div></div>
  ${tabs([['active', 'Ждут съёмки', '#/certs', x.active.count], ['used', 'Использованы', '#/certs?f=used', x.used.count], ['expired', 'Срок вышел', '#/certs?f=expired', x.expired.count], ['stats', 'Статистика', '#/certs?f=stats']], f)}
  ${f === 'stats' ? statsView(d, x, cur) : html`<div class="list">${list.map((c) => certCard(d, c, cur))}</div>${list.length ? '' : empty('Здесь пока пусто.')}`}
  <div class="cols2">${gaps.length ? html`<section class="panel"><h2>Допиши имена</h2><p class="hint">Без имени скидка и статистика этому человеку не засчитаются.</p>${gaps.map(({ c, buyer, recipient }) => html`<p class="row"><a class="link" href="#/cert/${c.id}">${num(c.amount) ? `${c.amount} ${cur}` : 'Без суммы'}${c.soldOn ? ', ' + long(c.soldOn) : ''}</a><span class="sub">${[buyer && 'кто купил', recipient && 'кто пришёл'].filter(Boolean).join(' и ')}</span></p>`)}</section>` : ''}
  ${old.length ? html`<section class="panel"><h2>Похоже на продажу сертификата</h2><p class="hint">Эти записи лежат в съёмках. Если это была продажа, перенеси их сюда, доход не изменится.</p>${old.map((s) => html`<p class="row"><a href="#/shoot/${s.id}">${clientName(d, s.clientId)}${s.date ? ', ' + long(s.date) : ''}, ${s.price} ${cur}</a><button class="chip" data-act="cert-from" data-id="${s.id}">Перенести</button></p>`)}</section>` : ''}</div>`;
}
function certCard(d, c, cur) {
  const to = recipientOf(d, c), s = certShoot(d, c), self = to && to === c.buyerId, name = clientName(d, to) || c.recipient, open = !c.usedOn;
  return html`<article class="card"><a href="#/cert/${c.id}"><b>${typeName(d, c.typeId) || 'Вид не указан'}</b><span class="pct">${num(c.amount) ? `${c.amount} ${cur}` : 'без суммы'}</span></a>
    <dl class="pairs"><div><dt>Кто купил</dt><dd>${c.buyerId && clientName(d, c.buyerId) ? html`<a class="link" href="#/client/${c.buyerId}">${clientName(d, c.buyerId)}</a>` : 'не указан'}</dd></div><div><dt>${open ? 'Для кого' : 'Кто пришёл'}</dt><dd>${self ? 'себе' : to && clientName(d, to) ? html`<a class="link" href="#/client/${to}">${name}</a>` : name || 'не указан'}</dd></div></dl>
    <span class="sub">${[c.soldOn && 'куплен ' + long(c.soldOn), s && s.date ? 'съёмка ' + long(s.date) : c.usedOn ? 'использован ' + long(c.usedOn) : c.validUntil && 'до ' + long(c.validUntil)].filter(Boolean).join(' · ')}</span>
    <div class="chips">${s ? html`<a class="chip" href="#/shoot/${s.id}">Съёмка</a>` : ''}${open ? html`<a class="chip on" href="#/shoot/new?cert=${c.id}">Записать на съёмку</a><button class="chip" data-act="cert-used" data-id="${c.id}">Уже использован</button>` : ''}</div></article>`;
}
function statsView(d, x, cur) {
  const top = Math.max(1, ...x.types.map((t) => t.count)), pcs = (n) => `${n} шт.`;
  return html`<div class="cols3"><section class="panel"><h2>Кто приходит по подарку</h2><dl><div><dt>Пришли на съёмку</dt><dd>${x.came}</dd></div><div><dt>Из них новые клиенты</dt><dd>${x.fresh}</dd></div><div><dt>Вернулись за обычной съёмкой</dt><dd>${x.back.length}${x.came ? `, ${Math.round((x.back.length / x.came) * 100)}%` : ''}</dd></div></dl>
    ${x.back.length ? html`<p class="sub">Вернулись: ${x.back.map((p, i) => html`${i ? ', ' : ''}<a class="link" href="#/client/${p.id}">${clientName(d, p.id)}</a>`)}</p>` : ''}<p class="hint">Считаются сертификаты, привязанные к съёмке. Купленные себе сюда не входят.</p></section>
  <section class="panel"><h2>Какие виды покупают</h2><div class="bars">${x.types.map((t) => html`<div class="brow"><span>${typeName(d, t.id) || 'Вид не указан'}</span><b>${pcs(t.count)}, ${cash(t.sum)} ${cur}</b><i class="bar"><i style="width:${(t.count / top) * 100}%"></i></i></div>`)}</div>${x.types.length ? '' : empty('Сертификатов пока нет.')}</section>
  <section class="panel"><h2>Кто покупает</h2>${x.buyers.slice(0, 15).map((b) => html`<p class="row"><a class="link" href="#/client/${b.id}">${clientName(d, b.id)}</a><span>${pcs(b.count)}, ${cash(b.sum)} ${cur}</span></p>`)}${x.buyers.length ? '' : empty('Покупатели появятся, когда у сертификатов будут имена.')}</section></div>`;
}
export function certForm(d, id, q) {
  const today = todayISO(), c = byId(d.certs, id) || { soldOn: today, validUntil: certUntil(today), buyerId: q.get('buyer') || '' }, cur = settingsOf(d).currency, s = certShoot(d, c), to = recipientOf(d, c);
  return html`${head(c.id ? 'Сертификат' : 'Новый сертификат', '', '#/certs')}<form data-form="cert" data-id="${c.id || ''}" class="panel">${c.id ? html`<p class="sub">${CERT_STATES[certState(c, today)]}</p>` : ''}
  ${clientField(d, 'Кто купил', 'buyer', c.buyerId)}
  ${s ? html`<p class="row"><span>Кто пришёл: <a class="link" href="#/client/${to}">${clientName(d, to)}</a></span><a class="link" href="#/shoot/${s.id}">Съёмка</a></p>` : field(c.usedOn ? 'Кто пришёл' : 'Для кого', 'recipient', clientName(d, to) || c.recipient, { ph: c.usedOn ? 'Имя' : 'Можно оставить пустым', list: 'people' })}
  ${select('Вид съёмки', 'typeId', c.typeId, [['', 'Выбрать'], ...typesOf(d).map((t) => [t.id, t.name])])}
  ${select('Пакет', 'packageId', c.packageId, [['', 'На сумму'], ...alive(d.packages).map((p) => [p.id, `${p.name}${p.price ? `, ${p.price} ${cur}` : ''}`])])}${field(`Сумма, ${cur}`, 'amount', c.amount, { type: 'number', mode: 'decimal', min: 0 })}
  <div class="two">${field('Куплен', 'soldOn', c.soldOn, { type: 'date' })}${field('Действует до', 'validUntil', c.validUntil, { type: 'date' })}</div><p class="hint">Срок ставится сам: полгода с даты покупки. Его можно поправить.</p>${c.id && !s ? field('Использован', 'usedOn', c.usedOn, { type: 'date' }) : ''}${field('Заметка', 'note', c.note, { area: true })}<button class="btn">Сохранить</button></form>
  ${c.id ? '' : html`<p class="hint">Покупателю сертификат сразу засчитается к скидке как одна съёмка. Получателю засчитается сама съёмка.</p>`}
  ${c.id ? html`<p class="foot">${c.usedOn ? html`<span></span>` : html`<a class="link" href="#/shoot/new?cert=${c.id}">Записать на съёмку</a>`}<button class="link danger" data-act="del" data-col="certs" data-id="${c.id}" data-to="#/certs">Удалить</button></p>` : ''}`;
}
