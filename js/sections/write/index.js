// «Кому пора написать»: постоянные клиенты, которые давно не снимались. Ритм — в rules/orgs.js.
import * as store from '../../core/store.js';
import { html, head, empty, contacts } from '../../core/ui.js';
import { render } from '../../core/router.js';
import { toWrite, settingsOf, todayISO, days, scriptsFor, fillScript, byId } from '../../rules/index.js';
import { clientTabs } from '../orgs/view.js';
import { topRight } from '../today/view.js';
const cash = (v) => Math.round(v).toLocaleString('ru-RU'), FEW = 12; let all = false;
function view(d) {
  const { late, sleep } = toWrite(d, todayISO()), cur = settingsOf(d).currency, text = scriptsFor(d, 'loyalty')[0];
  const card = ({ c, r }) => html`<article class="card"><a href="#/client/${c.id}"><b>${c.name}</b></a><p>Обычно раз в ${days(r.every)}, прошло ${days(r.since)}</p><p class="sub">Съёмок: ${r.count}, ${cash(r.sum)} ${cur}</p>
    ${text ? html`<details><summary>Текст сообщения</summary><p class="msg">${fillScript(text.text, d, { clientId: c.id })}</p><button class="btn small ghost" data-act="copy">Скопировать</button></details>` : ''}
    <div class="chips">${contacts(c).concat((c.people || []).flatMap((p) => contacts({ phone: p.phone, instagram: p.instagram, telegram: p.nick }))).filter(([n]) => n !== 'Позвонить').map(([n, u]) => html`<a class="chip" href="${u}" target="_blank" rel="noopener">${n}</a>`)}<button class="chip" data-act="org-wrote" data-id="${c.id}">Сообщение отправлено</button><button class="chip" data-act="write-never" data-id="${c.id}">Не напоминать</button></div></article>`;
  return html`${head('Клиенты', topRight())}${clientTabs(d, 'write')}
  <h2>Пора написать</h2><p class="hint">Прошло больше времени, чем обычно между съёмками.</p>${late.length ? html`<div class="cards">${late.map(card)}</div>` : empty('Сейчас все по графику.')}
  ${sleep.length ? html`<h2>Давно не было</h2><p class="hint">Снимались три раза или больше, но пропали. Сверху те, кто принёс больше.</p><div class="cards">${(all ? sleep : sleep.slice(0, FEW)).map(card)}</div>${!all && sleep.length > FEW ? html`<button class="btn ghost" data-act="write-more">Показать ещё ${sleep.length - FEW}</button>` : ''}` : ''}`;
}
export default {
  routes: { write: view }, nav: { write: 'clients' },
  actions: {
    'write-more'() { all = true; render(); },
    async 'write-never'(b) { if (!confirm(`Больше не напоминать про «${byId(store.data.clients, b.dataset.id).name}»? Вернуть можно в карточке, в «Изменить».`)) return; await store.save('clients', { id: b.dataset.id, noWrite: true }); render(); },
  },
};
