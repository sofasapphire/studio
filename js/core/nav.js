// Меню: слева на компьютере, снизу на телефоне. Новый раздел — строка в MENU.
import { html, $, icon } from './ui.js';
export const MENU = [
  ['today', 'Сегодня', 'today'], ['calendar', 'Календарь', 'cal'], ['shoots', 'Съёмки', 'camera'], ['board', 'Задачи', 'board'], ['clients', 'Клиенты', 'people'], ['finance', 'Финансы', 'money'],
  ['price', 'Прайс-лист', 'tag'], ['scripts', 'Скрипты', 'chat'], ['certs', 'Сертификаты', 'gift'], ['promos', 'Акции', 'star'], ['calc', 'Калькулятор скидок', 'percent'],
];
const PHONE = ['today', 'calendar', 'shoots'];
const link = ([id, name, ic], cls = '') => html`<a href="#/${id}" data-nav="${id}" class="${cls}">${icon(ic)}<span>${name}</span></a>`;
export function drawNav() {
  const nav = $('#nav'); if (nav.innerHTML) return;
  const item = (id) => link(MENU.find((x) => x[0] === id));
  nav.innerHTML = html`<div class="side">${link(['shoot/new', 'Новая съёмка', 'plus'], 'plus')}${MENU.map((x) => link(x))}<div class="grow"></div><span data-sync></span>${link(['settings', 'Настройки', 'gear'])}</div>
    <div class="tabs">${item(PHONE[0])}${item(PHONE[1])}${link(['shoot/new', 'Новая съёмка', 'plus'], 'plus')}${item(PHONE[2])}${link(['more', 'Ещё', 'more'])}</div>`;
}
export function markNav(id) {
  const tab = location.hash.startsWith('#/shoot/new') ? 'shoot/new' : id;
  document.querySelectorAll('#nav a').forEach((a) => {
    const on = a.dataset.nav === tab || (a.dataset.nav === 'more' && ![...PHONE, 'shoot/new'].includes(tab));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
export const moreView = () => html`<header class="top"><h1>Ещё</h1></header><div class="menu">${MENU.filter((x) => !PHONE.includes(x[0])).map((x) => link(x))}${link(['settings', 'Настройки', 'gear'])}</div>`;
