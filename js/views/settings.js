import { html, head, field } from '../ui.js';
import { settingsOf, typesOf } from '../logic.js';
import { isConnected, repoName, sync } from '../store.js';
const n = (l, k, st) => field(l, k, st[k], { type: 'number', mode: 'numeric', min: 0 });
const pw = html`<label class="field"><span>Пароль системы</span><input type="password" name="password" required autocomplete="current-password"></label>`;
const connectForm = (repo, title, hint) => html`<form data-form="connect" class="panel"><h2>${title}</h2><p class="hint">${hint}</p>${field('Закрытый репозиторий', 'repo', repo, { required: true })}<label class="field"><span>Ключ доступа GitHub</span><input type="password" name="token" required autocomplete="off"></label>${pw}<button class="btn small">Подключить</button><p class="err" role="alert"></p></form>`;
export function settingsView(d) {
  const st = settingsOf(d), lv = [0, 1, 2].map((i) => st.loyalty[i] || {});
  return html`${head('Настройки', '', '#/today')}
  <form data-form="settings" class="panel"><h2>Правила</h2>${field('Валюта', 'currency', st.currency)}${n('Предоплата, %', 'prepayPercent', st)}${n('Срок отдачи фото, дней', 'deliveryDays', st)}
    <h3>Напоминать</h3>${n('Об отдаче фото, за сколько дней', 'deliveryWarn', st)}${n('О памятке, за сколько дней до съёмки', 'prepDays', st)}${n('Клиенту скачать фото, через дней после отдачи', 'downloadAfter', st)}${n('И повторять каждые, дней', 'downloadRepeat', st)}${n('Попросить отзыв, через дней после скачивания', 'reviewAfter', st)}
    <h3>Скидка постоянным клиентам</h3>${lv.map((l, i) => html`<div class="two">${field('После съёмок', 'from' + i, l.from, { type: 'number', mode: 'numeric', min: 1 })}${field('Скидка, %', 'percent' + i, l.percent, { type: 'number', mode: 'decimal', min: 0 })}</div>`)}<button class="btn">Сохранить</button></form>
  <form data-form="types" class="panel"><h2>Виды съёмок</h2>${typesOf(d).map((t) => html`<div class="type"><input type="color" name="color:${t.id}" value="${t.color}" aria-label="Цвет: ${t.name}"><input name="name:${t.id}" value="${t.name}" required aria-label="Название вида"><button type="button" class="link danger" data-act="del" data-col="types" data-id="${t.id}">Удалить</button></div>`)}<div class="type"><input type="color" name="newColor" value="#5b5ea6" aria-label="Цвет нового вида"><input name="newName" placeholder="Новый вид" aria-label="Новый вид"></div><button class="btn small">Сохранить виды</button></form>
  ${isConnected() ? html`<section class="panel"><h2>Синхронизация</h2><p class="sub">Закрытый репозиторий ${repoName()}. ${sync.error || 'Работает.'}</p><button class="btn small ghost" data-act="sync">Обновить сейчас</button><details><summary>Заменить ключ GitHub</summary>${connectForm(repoName(), 'Новый ключ', 'Нужно, когда у старого ключа закончился срок. Данные сохранятся.')}</details></section>
  <form data-form="code" class="panel"><h2>Второе устройство</h2><p class="hint">Код зашифрован твоим паролем. Открой систему на втором устройстве, выбери «Второе устройство» и вставь его.</p>${pw}<button class="btn small">Скопировать код</button><p class="err" role="alert"></p></form>`
  : connectForm('sofasapphire/studio-data', 'Подключить GitHub', 'Без этого данные лежат только на этом устройстве.')}
  <section class="panel"><h2>Копия</h2><button class="btn small ghost" data-act="export">Скачать зашифрованную копию</button>
    <form data-form="import"><label class="field"><span>Загрузить из файла</span><input type="file" name="file" accept=".json,application/json" required></label><label class="field"><span>Пароль копии, если она зашифрована</span><input type="password" name="password" autocomplete="off"></label><button class="btn small ghost">Загрузить</button><p class="err" role="alert"></p></form></section>
  <p class="foot"><button class="link" data-act="lock">Заблокировать</button><button class="link danger" data-act="wipe">Стереть с этого устройства</button></p>`;
}
