import { html, head, field, select, empty } from '../../core/ui.js';
import { clientField, clientName } from '../../core/people.js';
import { alive, byId, certState, CERT_STATES, todayISO, addDays, fmtDate, settingsOf, num, norm } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const long = (iso) => fmtDate(iso, { day: 'numeric', month: 'short', year: 'numeric' });
export function certsView(d, _, q) {
  const today = todayISO(), cur = settingsOf(d).currency, f = q.get('f') || 'active', all = alive(d.certs), of = (k) => all.filter((c) => certState(c, today) === k);
  const list = of(f).sort((a, b) => ((a.soldOn || '') < (b.soldOn || '') ? 1 : -1)), sum = (l) => l.reduce((a, c) => a + num(c.amount), 0);
  const old = alive(d.shoots).filter((s) => !s.cancelled && num(s.price) && /сертификат/.test(norm(clientName(d, s.clientId))));
  return html`${head('Сертификаты', html`${topRight()}<a class="btn small" href="#/cert/new">Добавить</a>`)}
  <div class="stats"><div><b>${all.length}</b><span>продано всего</span></div><div><b>${sum(all)}</b><span>на сумму, ${cur}</span></div><div><b>${sum(of('active'))}</b><span>ещё не использовано, ${cur}</span></div></div>
  <div class="seg">${Object.entries({ active: 'Не использованы', used: 'Использованы', expired: 'Срок вышел' }).map(([k, n]) => html`<a href="#/certs?f=${k}" class="${k === f ? 'on' : ''}">${n} ${of(k).length}</a>`)}</div>
  <div class="list">${list.map((c) => html`<article class="card"><a href="#/cert/${c.id}"><b>${clientName(d, c.buyerId) || 'Покупатель не указан'}</b><span class="pct">${num(c.amount) ? `${c.amount} ${cur}` : 'без суммы'}</span><span class="sub">${[c.recipient && 'Для: ' + c.recipient, c.soldOn && 'куплен ' + long(c.soldOn), c.usedOn ? 'использован ' + long(c.usedOn) : c.validUntil && 'до ' + long(c.validUntil)].filter(Boolean).join(' · ')}</span></a>
    <div class="chips">${c.shootId ? html`<a class="chip" href="#/shoot/${c.shootId}">Съёмка</a>` : ''}${f === 'active' ? html`<button class="chip" data-act="cert-used" data-id="${c.id}">Уже использован</button>` : ''}</div></article>`)}</div>
  ${list.length ? '' : empty('Здесь пока пусто.')}
  ${old.length ? html`<section class="panel"><h2>Похоже на продажу сертификата</h2><p class="hint">Эти записи лежат в съёмках. Если это была продажа, перенеси их сюда, доход не изменится.</p>${old.map((s) => html`<p class="row"><a href="#/shoot/${s.id}">${clientName(d, s.clientId)}${s.date ? ', ' + long(s.date) : ''}, ${s.price} ${cur}</a><button class="chip" data-act="cert-from" data-id="${s.id}">Перенести</button></p>`)}</section>` : ''}
  <p class="hint">Когда клиент придёт по сертификату, открой съёмку и в блоке «Оплата» выбери «Оплатить сертификатом». В доход деньги попадут один раз, в день продажи.</p>`;
}
export function certForm(d, id) {
  const today = todayISO(), c = byId(d.certs, id) || { soldOn: today, validUntil: addDays(today, 365) }, cur = settingsOf(d).currency;
  return html`${head(c.id ? 'Сертификат' : 'Новый сертификат', '', '#/certs')}<form data-form="cert" data-id="${c.id || ''}" class="panel">${c.id ? html`<p class="sub">${CERT_STATES[certState(c, today)]}</p>` : ''}
  ${clientField(d, 'Кто купил', 'buyer', c.buyerId, { required: true })}${field('Для кого', 'recipient', c.recipient, { ph: 'Имя получателя' })}
  ${select('Пакет', 'packageId', c.packageId, [['', 'На сумму'], ...alive(d.packages).map((p) => [p.id, `${p.name}${p.price ? `, ${p.price} ${cur}` : ''}`])])}${field(`Сумма, ${cur}`, 'amount', c.amount, { type: 'number', mode: 'decimal', min: 0 })}
  <div class="two">${field('Куплен', 'soldOn', c.soldOn, { type: 'date' })}${field('Действует до', 'validUntil', c.validUntil, { type: 'date' })}</div>${c.id ? field('Использован', 'usedOn', c.usedOn, { type: 'date' }) : ''}${field('Заметка', 'note', c.note, { area: true })}<button class="btn">Сохранить</button></form>
  ${c.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="certs" data-id="${c.id}" data-to="#/certs">Удалить</button></p>` : ''}`;
}
