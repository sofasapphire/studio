// Меню: слева на компьютере, снизу на телефоне. Новый раздел — строка в нужной группе GROUPS.
import { html, $, icon, themeButton } from './ui.js';
const GROUPS = [
  ['Работа', [['today', 'Сегодня', 'today'], ['calendar', 'Календарь', 'cal'], ['shoots', 'Съёмки', 'camera'], ['board', 'Задачи', 'board'], ['content', 'Контент', 'insta']]],
  ['Клиенты', [['clients', 'Клиенты', 'people'], ['scripts', 'Скрипты', 'chat'], ['promos', 'Акции', 'star'], ['certs', 'Сертификаты', 'gift'], ['reviews', 'Отзывы', 'quote']]],
  ['Деньги', [['finance', 'Финансы', 'money'], ['price', 'Прайс-лист', 'tag'], ['calc', 'Калькулятор скидок', 'percent']]],
];
const MENU = GROUPS.flatMap((g) => g[1]);
const PHONE = ['today', 'calendar', 'shoots'];
const link = ([id, name, ic], cls = '') => html`<a href="#/${id}" data-nav="${id}" class="${cls}">${icon(ic)}<span>${name}</span></a>`;
export function drawNav() {
  const nav = $('#nav'); if (nav.innerHTML) return;
  const item = (id) => link(MENU.find((x) => x[0] === id));
  nav.innerHTML = html`<div class="side">${link(['shoot/new', 'Новая съёмка', 'plus'], 'plus')}${GROUPS.map(([name, items]) => html`<p class="group">${name}</p>${items.map((x) => link(x))}`)}<div class="grow"></div><span data-sync></span><div class="sidefoot">${link(['settings', 'Настройки', 'gear'])}${themeButton()}</div></div>
    <div class="tabs">${item(PHONE[0])}${item(PHONE[1])}${link(['shoot/new', 'Новая съёмка', 'plus'], 'plus')}${item(PHONE[2])}${link(['more', 'Ещё', 'more'])}</div>`;
}
export function markNav(id) {
  const tab = location.hash.startsWith('#/shoot/new') ? 'shoot/new' : id;
  document.querySelectorAll('#nav a').forEach((a) => {
    const on = a.dataset.nav === tab || (a.dataset.nav === 'more' && ![...PHONE, 'shoot/new'].includes(tab));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
export const moreView = () => html`<header class="top"><h1>Ещё</h1><div class="right">${themeButton()}</div></header>${GROUPS.map(([name, items]) => [name, items.filter((x) => !PHONE.includes(x[0]))]).map(([name, items]) => html`<p class="group">${name}</p><div class="menu">${items.map((x) => link(x))}</div>`)}<p class="group">Система</p><div class="menu">${link(['settings', 'Настройки', 'gear'])}</div>`;
