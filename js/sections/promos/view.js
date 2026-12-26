import { html, head, field, select, empty } from '../../core/ui.js';
import { birthdaysOf, clientKind, alive, typesOf, todayISO, fmtDate, daysBetween, promosOf, promosDue, fillPromo, nextBirthday, TRIGGERS } from '../../rules/index.js';
import { topRight } from '../today/view.js';
const about = (d, p) => (p.trigger === 'birthday' ? `За ${p.beforeDays || 0} дн. до дня рождения` : p.trigger === 'after' ? `Через ${p.afterDays || 0} дн. после съёмки: ${(typesOf(d).find((t) => t.id === p.typeId) || { name: 'любой вид' }).name}` : 'Вручную');
export function promosView(d) {
  const today = todayISO(), due = promosDue(d, today).filter((x) => x.promo.id), soon = birthdaysOf(alive(d.clients)).map((x) => ({ ...x, day: nextBirthday(x.birthday, today) })).filter((x) => daysBetween(today, x.day) <= 60).sort((a, b) => (a.day < b.day ? -1 : 1));
  const blank = alive(d.clients).filter((c) => clientKind(c) !== 'org' && !c.birthday && !(c.people || []).some((p) => p.birthday)).length;
  return html`${head('Акции', html`${topRight()}<a class="btn small" href="#/promo/new">Добавить</a>`)}
  <h2>Кому написать сейчас</h2>${due.length ? html`<div class="list">${due.map(({ promo, client, why, who, key }) => html`<div class="card"><a href="#/client/${client.id}"><b>${client.name}</b></a><p>${promo.name}: ${why}</p><p class="msg">${fillPromo(promo, client, who)}</p><button class="btn small ghost" data-act="copy">Скопировать</button><div class="chips"><button class="chip" data-act="promo-sent" data-id="${client.id}" data-promo="${key}">Сообщение отправлено</button><button class="chip" data-act="promo-never" data-id="${client.id}">Не предлагать акции</button></div></div>`)}</div>` : empty('Сейчас поводов нет.')}
  <h2>Мои акции</h2><div class="list">${promosOf(d).map((p) => html`<article class="card ${p.on ? '' : 'faded'}"><b>${p.name}</b><span class="pct">${p.percent ? p.percent + '%' : ''}</span><span class="sub">${about(d, p)}${p.gift ? ' · ' + p.gift : ''}${p.on ? '' : ' · выключена'}</span>
    <details><summary>Текст</summary><p class="msg">${fillPromo(p)}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details><div class="chips"><button class="chip" data-act="promo-on" data-id="${p.id}">${p.on ? 'Выключить' : 'Включить'}</button><a class="chip" href="#/promo/${p.id}">Изменить</a></div></article>`)}</div>
  <h2>Дни рождения за два месяца</h2>${soon.length ? html`<section class="panel rowgrid">${soon.map(({ c, who, day }) => html`<p class="row"><a href="#/client/${c.id}">${who ? `${who} (${c.name})` : c.name}</a><span class="sub">${fmtDate(day)}</span></p>`)}</section>` : empty('Дней рождения в ближайшие два месяца нет.')}
  ${blank ? html`<p class="hint">Без даты рождения: ${blank}. Впиши её в карточке клиента, и напоминание придёт само.</p>` : ''}`;
}
export function promoForm(d, id) {
  const p = promosOf(d).find((x) => x.id === id) || { on: true, trigger: 'manual', percent: '' };
  return html`${head(p.id ? 'Изменить акцию' : 'Новая акция', '', '#/promos')}<form data-form="promo" data-id="${p.id || ''}" class="panel">${field('Название', 'name', p.name, { required: true })}${select('Когда напоминать', 'trigger', p.trigger, TRIGGERS)}${select('После какой съёмки', 'typeId', p.typeId, [['', 'Любой'], ...typesOf(d).map((t) => [t.id, t.name])])}
  <div class="two">${field('За сколько дней до дня рождения', 'beforeDays', p.beforeDays, { type: 'number', min: 0 })}${field('Через сколько дней после съёмки', 'afterDays', p.afterDays, { type: 'number', min: 0 })}</div>
  <div class="two">${field('Скидка, %', 'percent', p.percent, { type: 'number', min: 0 })}${field('Подарок или условие', 'gift', p.gift)}</div>${field('Текст сообщения', 'text', p.text, { area: true, rows: 7 })}<p class="hint">Подставятся сами: {имя} {процент} {подарок}</p><button class="btn">Сохранить</button></form>
  ${p.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="promos" data-id="${p.id}" data-to="#/promos">Удалить</button></p>` : ''}`;
}
