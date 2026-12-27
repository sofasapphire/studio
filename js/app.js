// Точка входа: подключает разделы и запускает приложение. Новый раздел — импорт и строка в SECTIONS.
import * as store from './core/store.js';
import { register, start, render, renderIfClean, showSync } from './core/router.js';
import { moreView } from './core/nav.js';
import { toast } from './core/ui.js';
import suggest from './core/suggest.js';
import lock, { setVault } from './sections/lock/index.js';
import today from './sections/today/index.js';
import calendar from './sections/calendar/index.js';
import shoots from './sections/shoots/index.js';
import orgs from './sections/orgs/index.js';
import reviews from './sections/reviews/index.js';
import board from './sections/board/index.js';
import clients from './sections/clients/index.js';
import finance from './sections/finance/index.js';
import price from './sections/price/index.js';
import scripts from './sections/scripts/index.js';
import certs from './sections/certs/index.js';
import promos from './sections/promos/index.js';
import content from './sections/content/index.js';
import calc from './sections/calc/index.js';
import expenses from './sections/expenses/index.js';
import search from './sections/search/index.js';
import write from './sections/write/index.js';
import settings from './sections/settings/index.js';
import dups, { tidyTypes } from './sections/dups/index.js';
const SECTIONS = [lock, today, calendar, shoots, board, content, clients, orgs, reviews, finance, price, scripts, certs, promos, calc, expenses, search, write, settings, dups, suggest, { routes: { more: moreView } }];
SECTIONS.forEach(register);

store.setListener((what) => {
  if (what === 'sync') { showSync(); if (store.sync.state === 'error') toast(store.sync.error); return; }
  tidyTypes().then(renderIfClean);
});
addEventListener('online', () => store.syncNow());
document.addEventListener('visibilitychange', () => { if (store.data) { store.syncNow(); if (!document.hidden) renderIfClean(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
(async () => { const vault = await store.hasVault(); setVault(vault); if (vault && await store.unlockRemembered()) await tidyTypes(); start(); render(); })();
