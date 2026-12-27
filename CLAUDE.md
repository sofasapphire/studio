# CLAUDE.md — «Моя студия»

Отвечай на русском. Чистые HTML, CSS, JS без сборки. Открывай только нужный файл из таблицы, не читай проект целиком.

| Задача | Файл |
|---|---|
| Пункт меню, порядок меню | `js/core/nav.js` → `GROUPS` |
| Экран раздела | `js/sections/<раздел>/view.js` |
| Кнопки и формы раздела | `js/sections/<раздел>/index.js` |
| Расчёты дохода и средних | `js/rules/finance.js` |
| Суммы, скидка, доли | `js/rules/money.js`, `loyalty.js` |
| Напоминания (приложение и бот) | `js/rules/reminders.js` |
| Акции по умолчанию и поводы | `js/rules/promos.js` |
| Колонки доски по умолчанию | `js/rules/board.js` |
| Сертификаты: два человека, бонус, статистика, поводы написать | `js/rules/certs.js`; привязка к съёмке — `useCert` в `sections/shoots/index.js` |
| Отзывы: чей отзыв, последняя съёмка для подписи | `js/rules/reviews.js`; блок в карточке клиента — `sections/clients/card.js` |
| Расходы, общий поиск, «Кому пора написать» | `js/rules/expenses.js`, `search.js`, `toWrite` в `orgs.js`; экраны — `sections/expenses`, `search`, `write` |
| Накладки по времени | `clashes` в `js/rules/agenda.js`, предупреждение — `sections/shoots/index.js` |
| Меню и список «+» | `js/core/nav.js` (`GROUPS`, `ADD`) |
| Подстановки в тексты `{имя}` | `js/rules/scripts.js` |
| Этапы съёмки | `js/rules/stages.js` |
| Настройки по умолчанию | `js/rules/settings.js` |
| Задачи: список, канбан, сроки, карточка (образец — Битрикс24); контент на доске | `js/rules/board.js`, `js/sections/board/` |
| Стадии канбана: карандаш в заголовке колонки, «+ Стадия», экран `#/columns` | `columnEdit`, `columnNew`, `columnsView` в `js/sections/board/view.js` |
| Комментарии к задачам, публикациям, съёмкам | `js/core/chat.js`, `talkOf` в `js/sections/board/index.js` |
| Стрелка «Назад» ведёт на предыдущий экран | `walk`, `go`, `goBack` в `js/core/router.js` |
| Контент-план, шаги подготовки, приём плана из `content.json` | `js/rules/content.js`, `js/sections/content/`, `pullPlan` в `js/core/store.js` |
| Светлая и чёрная тема | `js/core/theme.js`, цвета — переменные в начале `css/base.css` (новый цвет задавать в обеих темах) |
| Второе оформление «с переливом» и выбор темы | `css/look.css` (`data-look=glow`), кнопки выбора — `sections/settings/view.js` |
| Скрипты по этапам, стандартные тексты | `js/rules/scripts.js`, `js/sections/scripts/` |
| Карточка клиента, поля с автосохранением | `js/sections/clients/card.js`, `quickSave` в `index.js` |
| Виды съёмок клиента и пометка к съёмке одной строкой | `js/rules/about.js` |
| Задачи от Claude: поле `tasks` в `content.json` закрытого репозитория, добавляются один раз | `plannedTasks` в `js/rules/tasks.js`, `pullPlan` в `js/core/store.js` |
| Повторы | `js/rules/dups.js` |
| Виды и цвета дел, длительность | `js/rules/tasks.js` |
| События календаря, занятость, пересечения | `js/rules/agenda.js` |
| Организации: ритм, «пора написать» | `js/rules/orgs.js` |
| Фотик на главной | `js/sections/today/camera.js` |
| Хранение, синхронизация, загрузка файла | `js/core/store.js` |
| Шифрование | `js/core/crypto.js` |
| Поля, значки, шапка экрана | `js/core/ui.js`; поле «клиент» — `js/core/people.js` |
| Подсказки при вводе вместо длинных списков | `js/core/suggest.js`: `data-people` у поля — поиск по картотеке, `data-long` у `<select>` — поле с поиском, если вариантов больше 12. `<datalist>` для клиентов не использовать |
| Цвета и шрифты / карточки / меню / таблицы, доска, прайс | `css/base.css` / `blocks.css` / `nav.css` / `sections.css`; главная, календарь, съёмки, настройки — `screens.css`; раскладка под компьютер (сетка форм, блоки в 2–3 колонки) — `wide.css` |

Разделы: `today calendar shoots board clients orgs finance price scripts certs reviews promos calc settings dups lock expenses search write`.

## Как устроено
- `rules/` — только расчёты, без браузера. Всё импортируется из `rules/index.js`.
- Раздел экспортирует `{ routes, nav, actions, forms, input, ready }` (описание — в начале `core/router.js`). `data-act="имя"` → `actions`, `data-form="имя"` → `forms`. Имена уникальны на всё приложение.
- Изменение данных — только `store.save(коллекция, { id, поля })` и `store.remove`. Коллекции: `clients shoots packages scripts types tasks settings columns promos certs reviews content expenses`. Новую добавить в `COLLECTIONS` (`rules/merge.js`).
- Экран строится через html`…`: он экранирует текст. Готовый HTML строкой не вставлять.
- Клиент: `kind` = `person | pair | org`, внутри `people[]` (имя, телефон, ник, день рождения). Кто именно снимался — поле `who` съёмки.
- Дело (`tasks`): `kind` = `work | meeting | promise | personal`, `mins` — длительность. Личное в финансы и съёмки не попадает.
- Настройки: каждая тема — отдельная форма, `forms.settings` сохраняет только присланные поля.
- Пакет (`packages`): цена и состав правятся в «Прайс-листе», поле `text` — в «Скриптах».

## После правок
1. Новый файл — в список `FILES` в `sw.js`.
2. Менялись `js/rules/` или `core/crypto.js` — запустить `../sync-bot.sh` и отправить репозиторий `../data`.
3. Проверить ширину 390px и компьютер.
4. Личных данных в этом репозитории быть не должно: он открытый.
