import { html, head, field, select, empty } from '../../core/ui.js';
import { alive, byId, typesOf, settingsOf, num } from '../../rules/index.js';
export function priceView(d) {
  const cur = settingsOf(d).currency, packs = alive(d.packages).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || num(a.price) - num(b.price));
  const groups = [...typesOf(d), { id: '', name: 'Для любой съёмки' }].map((t) => ({ t, list: packs.filter((p) => (byId(d.types, p.typeId) ? p.typeId : '') === t.id) }));
  const none = groups.filter((g) => g.t.id && !g.list.length);
  return html`${head('Прайс-лист', html`<a class="btn small" href="#/package/new">Добавить пакет</a>`)}
  ${packs.length ? html`<p class="hint">«Скопировать» берёт готовое сообщение клиенту с ценой, «Записать» открывает новую съёмку.</p>` : ''}
  <div class="prices">${groups.filter((g) => g.list.length).map(({ t, list }) => {
    const all = list.length > 1 && list.every((p) => p.includes === list[0].includes) ? list[0].includes : '';
    return html`<section class="panel price"><h2>${t.name}</h2>${list.map((p) => html`<article><b>${p.name}${p.hours && !/час/i.test(p.name) ? html` <small>${p.hours} ч</small>` : ''}</b><strong>${num(p.price) ? `${p.price} ${cur}` : 'по запросу'}</strong>${p.includes && !all ? html`<p class="msg">${p.includes}</p>` : ''}
      <div class="chips"><button class="chip" data-act="price-copy" data-id="${p.id}">Скопировать</button><a class="chip" href="#/shoot/new?pack=${p.id}">Записать</a><a class="chip" href="#/package/${p.id}">Изменить</a></div></article>`)}${all ? html`<p class="msg">${all}</p>` : ''}</section>`;
  })}</div>
  ${packs.length ? '' : empty('Прайс-лист пуст. Добавь первый пакет: вид съёмки, что входит и сколько стоит.')}
  ${packs.length && none.length ? html`<p class="hint">Ещё нет цен: ${none.map((g) => g.t.name).join(', ')}.</p>` : ''}`;
}
export function packageForm(d, id, q) {
  const p = byId(d.packages, id) || { typeId: q.get('type') };
  return html`${head(p.id ? 'Изменить пакет' : 'Новый пакет', '', '#/price')}<form data-form="package" data-id="${p.id || ''}" class="panel">${select('Вид съёмки', 'typeId', p.typeId, [['', 'Любой'], ...typesOf(d).map((t) => [t.id, t.name])])}${field('Название', 'name', p.name, { required: true })}
  <div class="two">${field('Цена', 'price', p.price, { type: 'number', mode: 'decimal', min: 0 })}${field('Часов', 'hours', p.hours, { type: 'number', mode: 'decimal', min: 0 })}</div>${field('Что входит', 'includes', p.includes, { area: true, rows: 5 })}<button class="btn">Сохранить</button></form>
  ${p.id ? html`<p class="foot"><button class="link danger" data-act="del" data-col="packages" data-id="${p.id}" data-to="#/price">Удалить</button></p>` : ''}`;
}
