import { html, head, field, empty, tabs } from '../../core/ui.js';
import { clientName } from '../../core/people.js';
import { alive, byId, typesOf, todayISO, fmtDate } from '../../rules/index.js';
import { topRight } from '../today/view.js';
export function reviewsView(d, _, q) {
  const all = alive(d.reviews), f = ['new', 'site'].includes(q.get('f')) ? q.get('f') : 'all', fit = { all: () => true, new: (r) => !r.onSite, site: (r) => r.onSite };
  const list = all.filter(fit[f]).sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));
  return html`${head('Отзывы', html`${topRight()}<a class="btn small" href="#/review/new">Добавить</a>`)}
  ${tabs([['all', 'Все'], ['new', 'Ещё не на сайте'], ['site', 'На сайте']].map(([k, t]) => [k, t, `#/reviews?f=${k}`, all.filter(fit[k]).length]), f)}
  <div class="reviews">${list.map((r) => html`<article class="card review"><p class="msg">${r.text}</p><p><b>${r.name}</b><span class="sub">${[r.kind, r.date && fmtDate(r.date, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · ')}</span></p>
    <div class="chips"><button class="chip" data-act="review-copy" data-id="${r.id}">Скопировать</button><button class="chip ${r.onSite ? 'on' : ''}" data-act="review-site" data-id="${r.id}" aria-pressed="${!!r.onSite}">${r.onSite ? 'Уже на сайте' : 'Отметить: на сайте'}</button><a class="chip" href="#/review/${r.id}">Изменить</a></div></article>`)}</div>
  ${list.length ? '' : empty(all.length ? 'Здесь пока пусто.' : 'Сохраняй сюда отзывы клиентов, чтобы потом выбрать лучшие для сайта.')}`;
}
export function reviewForm(d, id, q) {
  const s = byId(d.shoots, q.get('shoot')), r = byId(d.reviews, id) || { date: todayISO(), shootId: s ? s.id : '', name: s ? clientName(d, s.clientId) : '', kind: s ? (byId(d.types, s.typeId) || {}).name : '' };
  return html`${head(r.id ? 'Отзыв' : 'Новый отзыв', '', '#/reviews')}<form data-form="review" data-id="${r.id || ''}" data-shoot="${r.shootId || ''}" class="panel">
  ${field('Имя', 'name', r.name, { required: true, list: 'people', ph: 'Как подписать отзыв' })}${field('Вид съёмки', 'kind', r.kind, { list: 'kinds', ph: 'Например, свадьба в Бресте' })}
  <label class="field"><span>Отзыв</span><textarea name="text" rows="7" required>${r.text || ''}</textarea></label>${field('Дата', 'date', r.date, { type: 'date' })}
  <label class="tick"><input type="checkbox" name="onSite" ${r.onSite ? 'checked' : ''}> Уже на сайте</label><button class="btn">Сохранить</button>
  <datalist id="people">${alive(d.clients).map((c) => html`<option value="${c.name}">`)}</datalist><datalist id="kinds">${typesOf(d).map((t) => html`<option value="${t.name}">`)}</datalist></form>
  ${r.id ? html`<p class="foot"><span></span><button class="link danger" data-act="del" data-col="reviews" data-id="${r.id}" data-to="#/reviews">Удалить</button></p>` : ''}`;
}
