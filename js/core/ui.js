// Мелкие помощники интерфейса. html`` экранирует всё, кроме вложенных html`` и массивов из них.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const show = (v) => (v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(show).join('') : esc(v));
export const html = (parts, ...vals) => new Raw(parts.reduce((a, p, i) => a + show(vals[i - 1]) + p));
export const $ = (sel, root = document) => root.querySelector(sel);

let toastTimer;
export function toast(text) {
  const t = $('#toast'); t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400);
}
// b — нажатая кнопка: на ней пару секунд видно, что текст скопирован.
export async function copy(text, b) {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const a = document.createElement('textarea'); a.value = text; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, text.length); ok = document.execCommand('copy'); a.remove();
  }
  toast(ok ? 'Скопировано' : 'Не получилось скопировать. Выдели текст и скопируй вручную');
  if (ok && b && !b.dataset.was) { b.dataset.was = b.textContent; b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = b.dataset.was; delete b.dataset.was; }, 1800); }
}
export const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : u ? 'https://' + u : '');
export const nick = (v) => (v || '').trim().replace(/^https?:\/\/[^/]+\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
const digits = (v) => (v || '').replace(/\D/g, '');
// «8 029 …» и «29 …» — белорусские номера: приводим к 375.
const intl = (v) => { const n = digits(v); return n.length === 9 ? '375' + n : n.length === 11 && n.startsWith('80') ? '375' + n.slice(2) : n; };
export function contacts(c) {
  if (!c) return [];
  return [
    c.telegram && ['Telegram', `https://t.me/${encodeURIComponent(nick(c.telegram))}`],
    c.instagram && ['Instagram', `https://instagram.com/${encodeURIComponent(nick(c.instagram))}`],
    c.phone && ['Позвонить', `tel:+${intl(c.phone)}`],
    c.phone && ['WhatsApp', `https://wa.me/${intl(c.phone)}`],
  ].filter(Boolean);
}
const P = {
  search: 'M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L20 20',
  today: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', plus: 'M12 5v14M5 12h14',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 010 6.500M18 14.500c2.300.700 3.500 2.700 3.500 5.500',
  chat: 'M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7', pin: 'M12 21c4-5 6-8 6-11a6 6 0 10-12 0c0 3 2 6 6 11zM12 12a2 2 0 100-4 2 2 0 000 4', board: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z', money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5M6 9v0M18 15v0', tag: 'M4 4h8l8 8-8 8-8-8zM8 8v0', gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-3-4s3 4 3 4c0 0 1-4 3-4s2 4-3 4',
  star: 'M12 4l2.400 5.200 5.600.600-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L4 9.800l5.600-.600z', percent: 'M6 18L18 6M7.500 9a1.500 1.500 0 100-3 1.500 1.500 0 000 3M16.500 18a1.500 1.500 0 100-3 1.500 1.500 0 000 3', more: 'M5 12v0M12 12v0M19 12v0',
  quote: 'M4 12h6v6H4zM4 12c0-4 1.500-6 5-7M14 12h6v6h-6zM14 12c0-4 1.500-6 5-7', back: 'M15 5l-7 7 7 7', insta: 'M8 4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4V8a4 4 0 014-4zM12 15.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7M16.500 7.500v0', play: 'M4 5h16v14H4zM10 9l5 3-5 3z', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.500 9v0', story: 'M12 20a8 8 0 100-16 8 8 0 000 16M12 9v6M9 12h6', fire: 'M12 3c.500 4 5 5.500 5 10.500a5 5 0 01-10 0c0-2 1-3.500 2-4.500 0 1.500.700 2.500 1.500 2.500C11.500 9 10.500 6 12 3z', check: 'M5 6l2 2 3-4M5 16l2 2 3-4M13 7h7M13 17h7', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', sun: 'M12 16a4 4 0 100-8 4 4 0 000 8M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4', pencil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', moon: 'M20 14.5A8 8 0 019.500 4a8 8 0 1010.500 10.500z', next: 'M9 5l7 7-7 7',
};
export const icon = (n) => new Raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`);
// Солнце — светлая тема, луна — чёрная. Какой значок виден, решает css/nav.css, переключает core/theme.js.
export const themeButton = () => html`<button type="button" class="ib theme" aria-label="Сменить тему: светлая или чёрная">${icon('sun')}${icon('moon')}</button>`;
export const field = (label, name, value, o = {}) => html`<label class="field"><span>${label}</span>
  ${o.area ? html`<textarea name="${name}" rows="${o.rows || 3}" placeholder="${o.ph || ''}">${value ?? ''}</textarea>`
    : html`<input name="${name}" type="${o.type || 'text'}" value="${value ?? ''}" placeholder="${o.ph || ''}" ${o.required ? 'required' : ''} inputmode="${o.mode || ''}" ${o.list ? html`list="${o.list}"` : ''} ${o.people ? 'data-people' : ''} autocomplete="${o.ac || 'off'}" step="any" min="${o.min ?? ''}">`}</label>`;
export const select = (label, name, value, options, long) => html`<label class="field"><span>${label}</span><select name="${name}" ${long ? 'data-long' : ''}>
  ${options.map(([v, t]) => html`<option value="${v}" ${v === (value || '') ? 'selected' : ''}>${t}</option>`)}</select></label>`;
export const isWide = () => matchMedia('(min-width:900px)').matches;
export const tabs = (items, now) => html`<div class="seg">${items.map(([k, t, href, n]) => html`<a href="${href}" class="${k === now ? 'on' : ''}">${t}${n == null ? '' : html` <small>${n}</small>`}</a>`)}</div>`;
export const head = (title, right = '', back) => html`<header class="top">${back ? html`<a class="ib" href="${back}" aria-label="Назад">${icon('back')}</a>` : ''}<h1>${title}</h1><div class="right">${right}</div></header>`;
export const empty = (text, action = '') => html`<div class="empty"><p>${text}</p>${action}</div>`;
// Цвета заголовков колонок: задачи, съёмки, прайс-лист.
export const HUES = ['#5cc8f2', '#7ddbe0', '#ffc766', '#b9b1f5', '#ffa9c6', '#9fd6b4'];
