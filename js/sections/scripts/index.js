// Скрипты: тексты сообщений и сборка сообщения по пакету из прайс-листа.
import * as store from '../../core/store.js';
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { scriptsView, scriptForm, offerForm, composeUpdate } from './view.js';
export default {
  routes: { scripts: scriptsView, script: scriptForm, offer: offerForm }, nav: { script: 'scripts', offer: 'scripts' },
  ready() { const f = $('[data-form=compose]'); if (f) composeUpdate(f, store.data); },
  input(e, f) { if (f && f.dataset.form === 'compose') composeUpdate(f, store.data); },
  forms: {
    compose() {},
    async script(v, f) { await store.save('scripts', { ...(f.dataset.id && { id: f.dataset.id }), ...v }); go('#/scripts'); },
    async offer(v, f) { await store.save('packages', { id: f.dataset.id, text: v.text }); go('#/scripts'); },
  },
};
