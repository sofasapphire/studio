// Комментарии: у задач, публикаций и съёмок одинаковые. key — id задачи, «content:публикация/шаг» или «shoot:съёмка».
// Кнопки и форму обрабатывает sections/board/index.js.
import { html } from './ui.js';
import { fmtDate } from '../rules/index.js';
export const chatForm = (key, send = 'Отправить') => html`<form data-form="task-talk" data-id="${key}" class="inline"><textarea name="text" rows="1" required placeholder="Написать комментарий" aria-label="Комментарий"></textarea><button class="btn small">${send}</button></form>`;
// Плашка на карточке: по нажатию открывается поле.
export const chatOpen = (key) => html`<button type="button" class="talk-open" data-act="talk-open" data-id="${key}">Написать комментарий</button>`;
// about(x) — к чему относится комментарий, необязательно.
export const chatBox = (key, list, about = () => '') => html`<section class="tchat"><h2>Комментарии</h2><div class="tmsgs">${(list || []).length ? list.map((x) => html`<div class="bubble">${about(x) ? html`<small>${about(x)}</small>` : ''}<p class="msg">${x.text}</p><small>${fmtDate(x.date, { day: 'numeric', month: 'short' })}${x.time ? `, ${x.time}` : ''}<button type="button" class="link" data-act="talk-del" data-id="${key}" data-com="${x.id}">Удалить</button></small></div>`) : html`<p class="sub">Здесь можно записывать детали и договорённости.</p>`}</div>${chatForm(key)}</section>`;
