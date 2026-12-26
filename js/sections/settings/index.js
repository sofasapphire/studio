// Настройки, подключение GitHub, копии. Здесь же общие кнопки «Удалить» и «Скопировать».
import * as store from '../../core/store.js';
import { $, toast, copy, html } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { alive, todayISO, dupCount } from '../../rules/index.js';
import { settingsView } from './view.js';
import { tidyTypes } from '../dups/index.js';
const KEYS = ['monthGoal', 'prepayPercent', 'deliveryDays', 'deliveryWarn', 'prepDays', 'downloadAfter', 'galleryWarn', 'reviewAfter'];
export default {
  routes: { settings: settingsView },
  actions: {
    copy(b) { copy($('.msg', b.parentElement).textContent); },
    async del(b) { if (!confirm('Удалить?')) return; await store.remove(b.dataset.col, b.dataset.id); if (b.dataset.to) go(b.dataset.to); else render(); },
    async sync() { await store.syncNow(); render(); if (store.sync.state === 'ok') toast('Всё обновлено'); },
    async export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(await store.exportBox())], { type: 'application/json' })); a.download = `studio-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    lock: () => store.lock(),
    async wipe() { if (confirm(store.isConnected() && store.sync.state === 'ok' ? 'Стереть данные с этого устройства? В репозитории они останутся.' : 'Данные есть только на этом устройстве или ещё не отправлены. Стереть безвозвратно?')) await store.wipe(); },
  },
  forms: {
    async recovery(v, f) {
      const code = await store.makeRecovery(v.password), box = f.closest('.panel');
      box.innerHTML = html`<h2>Твой код восстановления</h2><p class="msg code">${code}</p><button class="btn small" data-act="copy">Скопировать</button><p class="hint">Показываю один раз. Сохрани его отдельно от пароля: в заметке на телефоне или на бумаге.</p>`;
    },
    async connect(v) { await store.connect(v.password, { repo: v.repo.trim(), token: v.token.trim() }); await tidyTypes(); render(); toast('Подключено'); },
    async code(v) { await copy(await store.connectCode(v.password)); },
    async import(v) {
      let j; try { j = JSON.parse(await v.file.text()); } catch { throw new Error('Не получилось прочитать файл'); }
      await store.importFile(j, v.password); await tidyTypes(); const n = alive(store.data.shoots).length;
      if (dupCount(store.data)) go('#/dups'); else if (n) go('#/finance'); else render(); toast(`Загружено. Съёмок в базе: ${n}`);
    },
    // Форма сохраняет только те поля, которые на ней есть.
    async settings(v) {
      const r = { id: 'main', ...Object.fromEntries(KEYS.filter((k) => k in v).map((k) => [k, Number(v[k]) || 0])) };
      if ('currency' in v) r.currency = v.currency.trim() || 'BYN';
      if ('from0' in v) r.loyalty = [0, 1, 2].filter((i) => Number(v['from' + i])).map((i) => ({ from: Number(v['from' + i]), percent: Number(v['percent' + i]) || 0 }));
      await store.save('settings', r); render(); toast('Сохранено');
    },
    async kinds(v) { await store.save('settings', { id: 'main', kindColors: v }); render(); toast('Сохранено'); },
    async types(v) {
      for (const t of alive(store.data.types)) { const name = v['name:' + t.id], color = v['color:' + t.id]; if (name && (name !== t.name || color !== t.color)) await store.save('types', { id: t.id, name, color }); }
      if (v.newName.trim()) await store.save('types', { name: v.newName.trim(), color: v.newColor }); await tidyTypes();
      render(); toast('Сохранено');
    },
  },
};
