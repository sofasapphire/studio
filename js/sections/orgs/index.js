// Организации — клиенты с kind = 'org'. Ритм и напоминания — в rules/orgs.js.
import * as store from '../../core/store.js';
import { render } from '../../core/router.js';
import { todayISO } from '../../rules/index.js';
import { orgsView } from './view.js';
export default {
  routes: { orgs: orgsView }, nav: { orgs: 'clients' },
  actions: {
    async 'org-make'(b) { await store.save('clients', { id: b.dataset.id, kind: 'org' }); render(); },
    async 'org-no'(b) { await store.save('clients', { id: b.dataset.id, notOrg: true }); render(); },
    async 'org-wrote'(b) { await store.save('clients', { id: b.dataset.id, contactedOn: todayISO() }); render(); },
  },
};
