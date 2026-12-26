// Калькулятор скидки: процент <-> итоговая цена, плюс наибольшая скидка при заданном минимуме.
import { priceTabs } from '../price/view.js';
import { html, head, field, select, $ } from '../../core/ui.js';
import { alive, byId, loyaltyOf, settingsOf, plural } from '../../rules/index.js';
const r2 = (v) => Math.round(v * 100) / 100;
const pct = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const cash = (v) => String(r2(v)).replace('.', ',');
export function calcView(d, _, q) {
  const st = settingsOf(d), c = byId(d.clients, q.get('client'));
  const people = alive(d.clients).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return html`${head('Калькулятор скидок', '', c ? `#/client/${c.id}` : '#/price')}${priceTabs('calc')}<form data-form="calc" class="panel">
  <div>${select('Клиент', 'client', c ? c.id : '', [['', 'Без клиента'], ...people.map((x) => [x.id, x.name])])}<p class="hint" id="calc-client"></p></div>
  ${select('Пакет', 'pack', '', [['', 'Своя цена'], ...alive(d.packages).filter((p) => Number(p.price)).map((p) => [p.id, `${p.name}, ${p.price} ${st.currency}`])])}
  ${field(`Цена без скидки, ${st.currency}`, 'price', '', { type: 'number', mode: 'decimal', min: 0 })}
  <div><div class="two">${field('Скидка, %', 'discount', c ? loyaltyOf(d, c.id).percent || '' : '', { type: 'number', mode: 'decimal', min: 0 })}${field(`Цена со скидкой, ${st.currency}`, 'final', '', { type: 'number', mode: 'decimal', min: 0 })}</div>
  <p class="hint">Меняй любое из двух полей, второе посчитается само.</p></div>
  ${field(`Меньше этой суммы не хочу, ${st.currency}`, 'floor', '', { type: 'number', mode: 'decimal', min: 0, ph: 'Необязательно' })}
  <div id="calc-out" role="status"></div><button class="btn">Создать съёмку с этой ценой</button></form>`;
}
export function calcUpdate(f, d, changed) {
  const cur = settingsOf(d).currency, n = (k) => Number(f[k].value) || 0, c = byId(d.clients, f.client.value), l = c && loyaltyOf(d, c.id);
  if (changed === 'client') f.discount.value = l && l.percent ? l.percent : '';
  if (changed === 'pack') { const p = byId(d.packages, f.pack.value); if (p) f.price.value = p.price; }
  if (changed === 'price') f.pack.value = '';
  $('#calc-client').textContent = l ? `${[`${l.shoots} ${plural(l.shoots, 'съёмка', 'съёмки', 'съёмок')}`, l.certs && `куплено сертификатов: ${l.certs}`, l.refs && `пришли по рекомендации: ${l.refs}`].filter(Boolean).join(', ')}, ${l.manual ? 'личная скидка' : 'скидка по твоим правилам'}: ${l.percent}%` : '';
  const price = n('price');
  if (changed === 'final') f.discount.value = price && f.final.value !== '' ? Math.round((1 - n('final') / price) * 1e6) / 1e4 : '';
  else f.final.value = price ? r2(price * (1 - n('discount') / 100)) : '';
  const out = $('#calc-out'), dis = n('discount'), final = n('final'), floor = n('floor');
  if (!price) { out.innerHTML = ''; return; }
  if (dis < 0 || dis > 100) { out.innerHTML = html`<p class="warn">${dis < 0 ? 'Цена со скидкой выше обычной.' : 'Скидка больше 100%.'}</p>`; return; }
  const max = Math.floor((1 - floor / price) * 1000) / 10;
  out.innerHTML = html`<p class="lead">Клиент платит ${cash(final)} ${cur}</p><p class="sub">Скидка ${pct(dis)}%, это ${cash(price - final)} ${cur}</p>
  ${floor > price ? html`<p class="warn">Минимум выше цены, скидку дать не получится.</p>` : floor ? html`<p>Можно дать скидку до ${pct(max)}%, это ${cash(price - floor)} ${cur}.</p>${final < floor ? html`<p class="warn">Сейчас цена ниже твоего минимума на ${cash(floor - final)} ${cur}.</p>` : ''}` : ''}`;
}
export function calcLink(f) {
  const v = (k) => f[k].value, price = Number(v('price')), dis = Number(v('discount')) || 0;
  if (!price) throw new Error('Укажи цену без скидки');
  if (dis < 0 || dis > 100) throw new Error('Проверь скидку');
  return '#/shoot/new?' + new URLSearchParams({ client: v('client'), pack: v('pack'), price, discount: dis });
}
