import { html, field } from '../../core/ui.js';
const pass = (label, name, ac) => html`<label class="field"><span>${label}</span><input type="password" name="${name}" required minlength="${ac === 'new-password' ? 10 : 1}" autocomplete="${ac}"></label>`;
const user = html`<input type="text" name="username" value="sofa" autocomplete="username" hidden>`;
export const unlockView = () => html`<div class="lock"><h1>Моя студия</h1>
  <form data-form="unlock">${user}${pass('Пароль', 'password', 'current-password')}
  <label class="tick"><input type="checkbox" name="remember"> Не спрашивать на этом устройстве</label>
  <button class="btn">Открыть</button><p class="err" role="alert"></p></form><p class="mid"><a class="link" href="#/forgot">Не помню пароль</a></p></div>`;
export const setupView = (mode) => html`<div class="lock"><h1>Моя студия</h1>
  <div class="seg"><a href="#/setup" class="${mode ? '' : 'on'}">Первый запуск</a><a href="#/setup/code" class="${mode ? 'on' : ''}">Второе устройство</a></div>
  ${mode ? html`<form data-form="setup-code">${user}
    <p class="hint">На первом устройстве открой настройки, раздел «Второе устройство», и скопируй код.</p>
    ${field('Код подключения', 'code', '', { area: true, rows: 4 })}${pass('Тот же пароль', 'password', 'current-password')}
    <button class="btn">Подключить</button><p class="err" role="alert"></p></form>`
  : html`<form data-form="setup">${user}
    <p class="hint">Придумай пароль от 10 знаков. Им шифруются все данные. Потом в настройках создай код восстановления: он поможет, если пароль забудется.</p>
    ${pass('Пароль', 'password', 'new-password')}${pass('Ещё раз', 'again', 'new-password')}
    <button class="btn">Начать</button><p class="err" role="alert"></p></form>`}<p class="mid"><a class="link" href="#/forgot">Не помню пароль</a></p></div>`;
export const forgotView = (vault) => html`<div class="lock"><h1>Вспомнить пароль</h1><form data-form="recover">
  ${field('Код восстановления', 'code', '', { required: true, ph: 'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX' })}
  ${vault ? '' : html`<p class="hint">На этом устройстве данных нет, возьму их из закрытого репозитория.</p>${field('Закрытый репозиторий', 'repo', 'sofasapphire/studio-data', { required: true })}<label class="field"><span>Ключ доступа GitHub</span><input type="password" name="token" required autocomplete="off"></label>`}
  <button class="btn">Показать пароль</button><p class="err" role="alert"></p></form>
  <p class="mid"><a class="link" href="#/">Назад</a></p>${vault ? html`<p class="mid"><button class="link danger" data-act="wipe">Кода нет: стереть всё и начать заново</button></p>` : ''}</div>`;
export const recoveredView = (password) => html`<div class="lock"><h1>Твой пароль</h1><div class="panel"><p class="msg code">${password}</p><button class="btn small ghost" data-act="copy">Скопировать</button></div><form data-form="recovered"><button class="btn">Войти</button><p class="err" role="alert"></p></form></div>`;
