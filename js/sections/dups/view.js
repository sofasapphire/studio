import { html, head, select, empty } from '../../core/ui.js';
import { byId, typesOf, fmtDate, settingsOf } from '../../rules/index.js';
import { sameClients, sameShoots } from '../../rules/index.js';
export function dupsView(d) {
  const cl = sameClients(d), { sure, maybe } = sameShoots(d), cur = settingsOf(d).currency;
  const line = (s) => html`<p class="sub"><a class="link" href="#/shoot/${s.id}">${(byId(d.clients, s.clientId) || {}).name || 'Без клиента'}</a> · ${[(byId(d.types, s.typeId) || {}).name, s.time, s.price ? `${s.price} ${cur}` : 'без суммы'].filter(Boolean).join(' · ')}</p>`;
  const types = typesOf(d).map((t) => [t.id, t.name]);
  return html`${head('Повторы', '', '#/settings/data')}
  ${cl.length || sure.length ? html`<section class="panel"><h2>Точные повторы</h2>
    ${cl.map((g) => html`<p>Клиент «${g[0].name}»: ${g.length} карточки</p>`)}
    ${sure.map(([a, b]) => html`<div class="note"><b>${fmtDate(a.date)}</b>${line(a)}${line(b)}</div>`)}
    <p class="hint">Останется по одной записи. Комментарии и заполненные поля сохранятся, оплаты не сложатся.</p><button class="btn" data-act="dups-all">Объединить всё</button></section>` : ''}
  ${maybe.length ? html`<h2>Похожие съёмки</h2><p class="hint">В один день, но что-то отличается. Останется первая.</p>${maybe.map(([a, b]) => html`<section class="panel"><b>${fmtDate(a.date)}</b>${line(a)}${line(b)}<div class="chips"><button class="chip" data-act="dup-join" data-a="${a.id}" data-b="${b.id}">Это одна съёмка</button><button class="chip" data-act="dup-keep" data-a="${a.id}" data-b="${b.id}">Это разные</button></div></section>`)}` : ''}
  ${!cl.length && !sure.length && !maybe.length ? empty('Повторов нет.') : ''}
  ${types.length > 1 ? html`<form data-form="type-join" class="panel"><h2>Объединить виды съёмок</h2><p class="hint">Одинаковые и похожие названия, например «Свадьба» и «Свадьбы», объединяются сами. Здесь можно объединить остальные.</p>${select('Убрать', 'from', '', [['', 'Выбрать'], ...types])}${select('Перенести съёмки в', 'to', '', [['', 'Выбрать'], ...types])}<button class="btn small">Объединить</button><p class="err" role="alert"></p></form>` : ''}`;
}
