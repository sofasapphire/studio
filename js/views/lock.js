import { html, field } from '../ui.js';
const pass = (label, name, ac) => html`<label class="field"><span>${label}</span><input type="password" name="${name}" required minlength="${ac === 'new-password' ? 10 : 1}" autocomplete="${ac}"></label>`;
const user = html`<input type="text" name="username" value="sofa" autocomplete="username" hidden>`;
export const unlockView = () => html`<div class="lock"><h1>Моя студия</h1>
  <form data-form="unlock">${user}${pass('Пароль', 'password', 'current-password')}
  <label class="tick"><input type="checkbox" name="remember"> Не спрашивать на этом устройстве</label>
  <button class="btn">Открыть</button><p class="err" role="alert"></p></form></div>`;
export const setupView = (mode) => html`<div class="lock"><h1>Моя студия</h1>
  <div class="seg"><a href="#/setup" class="${mode ? '' : 'on'}">Первый запуск</a><a href="#/setup/code" class="${mode ? 'on' : ''}">Второе устройство</a></div>
  ${mode ? html`<form data-form="setup-code">${user}
    <p class="hint">На первом устройстве открой настройки, раздел «Второе устройство», и скопируй код.</p>
    ${field('Код подключения', 'code', '', { area: true, rows: 4 })}${pass('Тот же пароль', 'password', 'current-password')}
    <button class="btn">Подключить</button><p class="err" role="alert"></p></form>`
  : html`<form data-form="setup">${user}
    <p class="hint">Придумай пароль от 10 знаков. Им шифруются все данные. Восстановить его нельзя, поэтому сохрани его в связке ключей.</p>
    ${pass('Пароль', 'password', 'new-password')}${pass('Ещё раз', 'again', 'new-password')}
    <button class="btn">Начать</button><p class="err" role="alert"></p></form>`}</div>`;
