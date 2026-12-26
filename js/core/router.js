// Переходы и общие обработчики. Раздел регистрируется объектом:
// { routes: { адрес: view(d, id, q, mode) }, nav: { адрес: пункт меню }, actions, forms, input(e, форма), ready() }
// Кнопка data-act="имя" вызывает actions.имя(кнопка), форма data-form="имя" — forms.имя(значения, форма).
import * as store from './store.js';
import { $, toast } from './ui.js';
import { drawNav, markNav } from './nav.js';
const routes = {}, navOf = {}, actions = {}, forms = {}, inputs = [], ready = [];
let locked = () => '', lastHash = '', dirty = false;
const put = (into, from, what) => { for (const k of Object.keys(from || {})) { if (into[k]) throw new Error(`Повтор: ${what} ${k}`); into[k] = from[k]; } };
export function register(s) {
  put(routes, s.routes, 'адрес'); put(actions, s.actions, 'кнопка'); put(forms, s.forms, 'форма'); Object.assign(navOf, s.nav);
  if (s.input) inputs.push(s.input); if (s.ready) ready.push(s.ready); if (s.locked) locked = s.locked;
}
// Путь по экранам: стрелка «Назад» возвращает туда, откуда пришли, а не всегда в один раздел. Форма после сохранения из пути убирается.
let trail = [];
const page = (h) => h.split('?')[0];
function walk(h) {
  if (trail.length > 1 && trail.at(-2) === h) trail.pop();
  else if (trail.length && page(trail.at(-1)) === page(h)) trail[trail.length - 1] = h;
  else trail = [...trail.filter((x) => page(x) !== page(h)), h].slice(-30);
  const back = $('.top [aria-label="Назад"]'); if (back && trail.length > 1) back.setAttribute('href', trail.at(-2));
}
export const go = (h) => { trail.pop(); if (location.hash === h) render(); else location.hash = h; };
export const goBack = (fallback) => go(trail.length > 1 ? trail.at(-2) : fallback);
export function render() {
  const main = $('#main'), same = lastHash === location.hash, y = scrollY; lastHash = location.hash; dirty = false;
  document.body.classList.toggle('locked', !store.data);
  if (!store.data) { main.innerHTML = locked(location.hash); return; }
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [a, id, mode] = path.split('/'), name = routes[a] ? a : 'today';
  main.innerHTML = routes[name](store.data, id, new URLSearchParams(qs), mode); main.dataset.page = name;
  walk(location.hash || '#/today'); drawNav(); markNav(navOf[name] || name); showSync();
  ready.forEach((f) => f()); scrollTo(0, same ? y : 0);
}
// Обновление после синхронизации не должно мешать, когда человек печатает.
export const renderIfClean = () => { if (!dirty && !(document.activeElement && document.activeElement.matches('input,textarea,select'))) render(); };
export function showSync() {
  document.querySelectorAll('[data-sync]').forEach((el) => {
    el.className = store.sync.state; el.title = store.sync.error;
    el.textContent = { local: 'только на этом устройстве', wait: 'ждёт отправки', busy: 'обновляю', ok: '', error: 'ошибка' }[store.sync.state];
  });
}
export function start() {
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act](b, e); });
  document.addEventListener('input', (e) => { const f = e.target.form; if (f) dirty = true; inputs.forEach((fn) => fn(e, f)); });
  document.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, err = $('.err', f), b = f.querySelector('button:not([type=button])'); if (b && b.disabled) return;
    if (err) err.textContent = ''; if (b) b.disabled = true;
    try { await forms[f.dataset.form](Object.fromEntries(new FormData(f)), f); } catch (x) {
      const text = x instanceof TypeError ? (navigator.onLine ? 'Не получилось. Обнови страницу и попробуй ещё раз' : 'Нет связи') : x.message; console.warn(x); if (err) err.textContent = text; else toast(text);
    } finally { if (b) b.disabled = false; }
  });
  addEventListener('hashchange', render);
  matchMedia('(min-width:900px)').addEventListener('change', () => { if (store.data) renderIfClean(); });
}
