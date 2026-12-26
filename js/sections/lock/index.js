// Вход, первый запуск, второе устройство, забытый пароль.
import * as store from '../../core/store.js';
import { $ } from '../../core/ui.js';
import { go, render } from '../../core/router.js';
import { unlockView, setupView, forgotView, recoveredView } from './view.js';
import { tidyTypes } from '../dups/index.js';
let vault = false, found = null;
export const setVault = (v) => { vault = v; };
export default {
  locked: (hash) => (hash === '#/forgot' ? forgotView(vault) : vault ? unlockView() : setupView(hash.includes('/code'))),
  forms: {
    async unlock(v) { try { await store.unlock(v.password, !!v.remember); } catch { throw new Error('Пароль не подошёл'); } await tidyTypes(); render(); },
    async setup(v) { if (v.password !== v.again) throw new Error('Пароли не совпали'); await store.create(v.password); go('#/settings/sync'); },
    async 'setup-code'(v) { await store.connectByCode(v.password, v.code); go('#/today'); render(); },
    async recover(v) { const conn = v.repo ? { repo: v.repo.trim(), token: v.token.trim() } : null; found = { conn, password: await store.recoverPassword(v.code, conn) }; $('#main').innerHTML = recoveredView(found.password); },
    async recovered() { const { conn, password } = found; if (conn) await store.connect(password, conn); else await store.unlock(password, false); found = null; await tidyTypes(); go('#/today'); render(); },
  },
};
