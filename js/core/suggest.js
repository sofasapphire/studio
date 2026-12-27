// Подсказки при вводе вместо длинных выпадающих списков. Пока ничего не введено, список закрыт.
// Поле с data-people ищет по картотеке; <select data-long> превращается в поле с поиском, когда вариантов много.
import * as store from './store.js';
import { html } from './ui.js';
import { peopleMatches, choose, forgetChosen } from './people.js';
import { norm } from '../rules/index.js';
const MAX = 8, MANY = 12;
let box, input = null, items = [], at = -1, picking = false;
const hide = () => { if (box) box.hidden = true; if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); } items = []; at = -1; };
const selectOf = (i) => (i.dataset.find === undefined ? null : i.nextElementSibling);
const shown = (s) => (s.value ? s.selectedOptions[0].textContent : '');
// Варианты «+ Новая пара» и «+ Новая организация» видны всегда, остальные ищутся по словам.
function optionMatches(s, text) {
  const words = norm(text).split(' ').filter(Boolean), all = [...s.options].filter((o) => o.value), plus = all.filter((o) => o.textContent.startsWith('+'));
  const hit = words.length ? all.filter((o) => !plus.includes(o) && words.every((w) => norm(o.textContent).includes(w))) : [];
  return { list: [...hit.slice(0, MAX), ...plus].map((o) => ({ title: o.textContent, sub: o.parentNode.label || '', value: o.value })), more: Math.max(0, hit.length - MAX), hits: hit.length };
}
function draw() {
  const s = selectOf(input), text = input.value, r = s ? optionMatches(s, text) : peopleMatches(store.data, text, MAX); items = r.list; at = -1;
  const none = s && norm(text) && !r.hits; if (!items.length && !none) { hide(); return; }
  if (!box) { box = document.createElement('div'); box.id = 'suggest'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Подсказки'); box.addEventListener('mousedown', (e) => e.preventDefault()); box.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) pick(Number(b.dataset.n)); }); document.body.append(box); }
  box.innerHTML = html`${none ? html`<p>Ничего не нашлось</p>` : ''}${items.map((x, n) => html`<div role="option" id="sg-${n}" data-n="${n}" aria-selected="false"><b>${x.title}</b>${x.sub ? html`<small>${x.sub}</small>` : ''}</div>`)}${r.more ? html`<p>Ещё ${r.more}. Допиши имя, чтобы сузить</p>` : ''}`;
  const p = input.getBoundingClientRect(); box.style.cssText = `left:${p.left + scrollX}px;top:${p.bottom + scrollY + 4}px;width:${p.width}px`; box.hidden = false; box.scrollTop = 0; input.setAttribute('aria-expanded', 'true');
}
function mark(n) {
  const all = box.querySelectorAll('[data-n]'); if (!all.length) return; at = (n + all.length) % all.length;
  all.forEach((x, i) => x.setAttribute('aria-selected', i === at)); all[at].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', `sg-${at}`);
}
const tell = (el) => { for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true })); };
function pick(n) {
  const x = items[n], i = input, s = selectOf(i); if (!x) return; hide(); picking = true;
  if (s) { s.value = x.value; i.value = shown(s); tell(s); } else { choose(x.client); i.value = x.value; tell(i); }
  picking = false;
}
const ours = (el) => el.matches && el.matches('input[data-people],input[data-find]');
document.addEventListener('input', (e) => { if (!picking && ours(e.target)) { input = e.target; draw(); } });
document.addEventListener('focusin', (e) => { if (ours(e.target)) { input = e.target; if (selectOf(input)) { input.select(); if (!input.value) draw(); } } });
document.addEventListener('focusout', (e) => {
  if (!ours(e.target)) return; hide(); const s = selectOf(e.target); if (!s) return;
  // Стёртое поле снимает выбор, недописанное возвращает прежний.
  if (!e.target.value.trim() && s.value) { s.value = ''; tell(s); } else e.target.value = shown(s);
});
document.addEventListener('keydown', (e) => {
  if (!input || e.target !== input || !box || box.hidden) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); mark(at + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(at < 0 ? -1 : at - 1); }
  else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); pick(at); } else if (e.key === 'Escape') { e.stopPropagation(); hide(); }
}, true);
addEventListener('resize', hide);
function ready() {
  hide(); input = null; forgetChosen();
  document.querySelectorAll('input[data-people]').forEach((i) => { i.setAttribute('role', 'combobox'); i.setAttribute('aria-expanded', 'false'); i.setAttribute('aria-autocomplete', 'list'); });
  document.querySelectorAll('select[data-long]').forEach((s) => {
    if (s.options.length <= MANY) return;
    const i = document.createElement('input'), blank = [...s.options].find((o) => !o.value); Object.assign(i, { type: 'text', autocomplete: 'off', value: shown(s), placeholder: `${(blank && blank.textContent) || 'Не выбрано'}: начни вводить` }); i.dataset.find = '';
    i.setAttribute('role', 'combobox'); i.setAttribute('aria-expanded', 'false'); if (s.getAttribute('aria-label')) i.setAttribute('aria-label', s.getAttribute('aria-label')); s.before(i); s.hidden = true;
  });
}
export default { ready };
